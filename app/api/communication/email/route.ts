import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type EmailBody = {
  subject: string;
  message: string;
  filters?: {
    department_id?: string;
    status?: string;
    flagged?: boolean;
  };
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as EmailBody;

    if (!body || !body.subject || !body.message) {
      return NextResponse.json({ error: "Subject and message are required." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, church_id")
      .eq("id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "admin") {
      return NextResponse.json({ error: "Only admins can send email broadcasts." }, { status: 403 });
    }

    const churchId = profile.church_id;

    let membersQuery = supabase
      .from("members")
      .select("id, full_name, email, status, department_id")
      .eq("church_id", churchId)
      .order("full_name", { ascending: true });

    if (body.filters?.department_id) {
      membersQuery = membersQuery.eq("department_id", body.filters.department_id);
    }

    if (body.filters?.status) {
      membersQuery = membersQuery.eq("status", body.filters.status);
    }

    const { data: members, error: membersError } = await membersQuery;

    if (membersError) {
      return NextResponse.json({ error: membersError.message }, { status: 500 });
    }

    let filteredMembers = (members ?? []) as Array<any>;

    if (body.filters?.flagged) {
      const memberIds = filteredMembers.map((m) => m.id).filter(Boolean);

      if (memberIds.length === 0) {
        filteredMembers = [];
      } else {
        const { data: attendanceRecords } = await supabase
          .from("attendance_records")
          .select("member_id, service_date, present")
          .in("member_id", memberIds)
          .order("service_date", { ascending: false });

        const groupedByMember = new Map<string, Array<{ present: boolean }>>();

        (attendanceRecords ?? []).forEach((record: any) => {
          const memberId = record.member_id;
          const existing = groupedByMember.get(memberId) ?? [];
          existing.push({ present: record.present });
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

    const recipients = filteredMembers
      .filter((m) => m.email && String(m.email).trim() !== "")
      .map((m) => ({ email: m.email, name: m.full_name }));

    if (recipients.length === 0) {
      return NextResponse.json({ error: "No members with an email address match the selected filters" }, { status: 400 });
    }

    const smtpHost = process.env.EMAIL_SMTP_HOST;
    const smtpPort = process.env.EMAIL_SMTP_PORT;
    const smtpUser = process.env.EMAIL_SMTP_USER;
    const smtpPassword = process.env.EMAIL_SMTP_PASSWORD;
    const fromName = process.env.EMAIL_FROM_NAME ?? "Church CMS";

    if (!smtpHost || !smtpPort || !smtpUser || !smtpPassword) {
      return NextResponse.json({ error: "Email is not configured on the server." }, { status: 500 });
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(smtpPort),
      secure: false,
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
    });

    let sentCount = 0;
    const failedRecipients: string[] = [];

    for (const recipient of recipients) {
      try {
        await transporter.sendMail({
          from: `"${fromName}" <${smtpUser}>`,
          to: recipient.email,
          subject: body.subject,
          text: body.message,
        });
        sentCount += 1;
      } catch (sendError) {
        failedRecipients.push(recipient.email);
      }
    }

    const { error: logError } = await supabase.from("communication_log").insert([
      {
        church_id: churchId,
        message: `[Email] ${body.subject}\n\n${body.message}`,
        recipient_count: sentCount,
        sent_by: user.id,
        sent_at: new Date().toISOString(),
      },
    ]);

    if (logError) {
      console.error("Failed to log email broadcast:", logError.message);
    }

    return NextResponse.json({
      success: true,
      recipientCount: sentCount,
      failedCount: failedRecipients.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}