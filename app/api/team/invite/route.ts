import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { normalizePhone } from '@/lib/phone';

export async function POST(request: Request) {
  try {
    const { email, role, departmentId, fullName, phone } = await request.json();

    let normalizedPhone: string | null = null;
    if (phone && String(phone).trim() !== '') {
      normalizedPhone = normalizePhone(String(phone));
      if (!normalizedPhone) {
        return NextResponse.json({ error: 'Enter a valid phone number, e.g. 08012345678.' }, { status: 400 });
      }
    }

    if (!email || !role) {
      return NextResponse.json({ error: 'Email and role are required.' }, { status: 400 });
    }

    if (!['admin', 'dept_head', 'clerk', 'finance'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    const { data: requesterProfile, error: profileError } = await supabase
      .from('profiles')
      .select('role, church_id')
      .eq('id', user.id)
      .single();

    if (profileError || !requesterProfile || requesterProfile.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can invite team members.' }, { status: 403 });
    }

    const churchId = requesterProfile.church_id;

    const adminClient = createSupabaseAdminClient();

    if (!adminClient) {
      return NextResponse.json({ error: 'Server misconfiguration: missing Supabase env vars.' }, { status: 500 });
    }

    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
      email,
      { redirectTo: `${new URL(request.url).origin}/auth/callback?type=invite` }
    );

    if (inviteError || !inviteData?.user) {
      return NextResponse.json({ error: inviteError?.message ?? 'Failed to send invite.' }, { status: 400 });
    }

    const newUserId = inviteData.user.id;

    const profilePayload: Record<string, unknown> = {
      id: newUserId,
      church_id: churchId,
      role,
      full_name: fullName && String(fullName).trim() ? String(fullName).trim() : null,
      phone: normalizedPhone,
    };

    const { error: insertProfileError } = await adminClient.from('profiles').insert([profilePayload]);

    if (insertProfileError) {
      await adminClient.auth.admin.deleteUser(newUserId).catch(() => {});
      return NextResponse.json({ error: insertProfileError.message }, { status: 400 });
    }

    if (role === 'dept_head' && departmentId) {
      await adminClient
        .from('departments')
        .update({ leader_id: newUserId })
        .eq('id', departmentId)
        .eq('church_id', churchId);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}