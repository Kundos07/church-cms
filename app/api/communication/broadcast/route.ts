import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { normalizePhone } from '@/lib/phone';
import { getUnitsPerRecipient, reserveUnits, refundUnits } from '@/lib/units';

type BroadcastBody = {
  message: string;
  dryRun?: boolean;
  filters?: {
    department_id?: string;
    status?: string;
    flagged?: boolean;
  };
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as BroadcastBody;

    if (!body || !body.message) {
      return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, church_id')
      .eq('id', user.id)
      .single();

    if (profileError || !profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can send broadcasts.' }, { status: 403 });
    }

    const churchId = profile.church_id;

    // Build members query scoped to church
    let membersQuery = supabase
      .from('members')
      .select('id, full_name, phone, status, department_id')
      .eq('church_id', churchId)
      .order('full_name', { ascending: true });

    if (body.filters?.department_id) {
      membersQuery = membersQuery.eq('department_id', body.filters.department_id);
    }

    if (body.filters?.status) {
      membersQuery = membersQuery.eq('status', body.filters.status);
    }

    const { data: members, error: membersError } = await membersQuery;

    if (membersError) {
      return NextResponse.json({ error: membersError.message }, { status: 500 });
    }

    let filteredMembers = (members ?? []) as Array<any>;

    // If flagged filter requested, compute flagged members using last 3 attendance records
    if (body.filters?.flagged) {
      const memberIds = filteredMembers.map((m) => m.id).filter(Boolean);

      if (memberIds.length === 0) {
        filteredMembers = [];
      } else {
        const { data: attendanceRecords } = await supabase
          .from('attendance_records')
          .select('member_id, service_date, present')
          .in('member_id', memberIds)
          .order('service_date', { ascending: false });

        const groupedByMember = new Map<string, Array<{ service_date: string; present: boolean }>>();

        (attendanceRecords ?? []).forEach((record: any) => {
          const memberId = record.member_id;
          const existing = groupedByMember.get(memberId) ?? [];
          existing.push({ service_date: record.service_date, present: record.present });
          groupedByMember.set(memberId, existing);
        });

        const flaggedMembers = new Set<string>();

        groupedByMember.forEach((records, memberId) => {
          const recentRecords = records.slice(0, 3);
          if (recentRecords.length >= 3 && recentRecords.every((r) => r.present === false)) {
            flaggedMembers.add(memberId);
          }
        });

        filteredMembers = filteredMembers.filter((m) => flaggedMembers.has(m.id));
      }
    }

    const recipients = filteredMembers.flatMap((m) => {
      const phone = normalizePhone(m.phone);
      return phone ? [{ phone, name: m.full_name }] : [];
    });

    if (recipients.length === 0) {
      return NextResponse.json({ error: 'No members match the selected filters' }, { status: 400 });
    }

    // Send via Twilio WhatsApp directly (no n8n)
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const whatsappFromNumber = process.env.TWILIO_WHATSAPP_FROM_NUMBER;

    if (!accountSid || !authToken || !whatsappFromNumber) {
      return NextResponse.json({ error: 'WhatsApp is not configured on the server.' }, { status: 500 });
    }

    const unitsPerRecipient = await getUnitsPerRecipient('whatsapp', body.message);
    const totalUnits = unitsPerRecipient * recipients.length;

    if (body.dryRun) {
      const adminClient = createSupabaseAdminClient();
      let balance = 0;
      if (adminClient) {
        const { data: wallet } = await adminClient
          .from('church_wallets')
          .select('balance')
          .eq('church_id', churchId)
          .maybeSingle();
        balance = wallet?.balance ?? 0;
      }
      return NextResponse.json({
        dryRun: true,
        recipientCount: recipients.length,
        unitsPerRecipient,
        totalUnits,
        balance,
        canSend: balance >= totalUnits,
      });
    }

    const reservation = await reserveUnits(churchId, 'whatsapp', totalUnits, `Broadcast to ${recipients.length} recipients`);
    if (!reservation.ok) {
      return NextResponse.json({ error: reservation.error }, { status: reservation.status });
    }

    const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

    let sentCount = 0;
    const failedRecipients: string[] = [];

    for (const recipient of recipients) {
      try {
        const params = new URLSearchParams();
        params.append('From', `whatsapp:${whatsappFromNumber}`);
        params.append('To', `whatsapp:${recipient.phone}`);
        params.append('Body', body.message);

        const res = await fetch(twilioUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${basicAuth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });

        if (res.ok) {
          sentCount += 1;
        } else {
          const errorBody = await res.text().catch(() => 'Unknown Twilio error');
          console.error(`WhatsApp send failed for ${recipient.phone}:`, errorBody);
          failedRecipients.push(recipient.phone);
        }
      } catch (sendError) {
        console.error(`WhatsApp request failed for ${recipient.phone}:`, sendError);
        failedRecipients.push(recipient.phone);
      }
    }

    const failedUnits = failedRecipients.length * unitsPerRecipient;
    await refundUnits(churchId, 'whatsapp', failedUnits, `Refund for ${failedRecipients.length} failed messages`);

    if (sentCount === 0) {
      return NextResponse.json({ error: 'Failed to send to any recipients.' }, { status: 500 });
    }

    const { error: logError } = await supabase.from('communication_log').insert([
      {
        church_id: churchId,
        message: body.message,
        recipient_count: sentCount,
        sent_by: user.id,
        sent_at: new Date().toISOString(),
      },
    ]);

    if (logError) {
      console.error('Failed to log broadcast:', logError.message);
    }

    return NextResponse.json({
      success: true,
      recipientCount: sentCount,
      failedCount: failedRecipients.length,
      unitsUsed: sentCount * unitsPerRecipient,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}