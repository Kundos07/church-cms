import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { normalizePhone } from '@/lib/phone';

export async function POST(request: Request) {
  try {
    const { profileId, role, departmentId, fullName, phone } = await request.json();

    if (!profileId || !role) {
      return NextResponse.json({ error: 'Profile ID and role are required.' }, { status: 400 });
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

    const { data: requesterProfile, error: requesterProfileError } = await supabase
      .from('profiles')
      .select('id, role, church_id')
      .eq('id', user.id)
      .single();

    if (requesterProfileError || !requesterProfile || requesterProfile.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can update team roles.' }, { status: 403 });
    }

    const adminClient = createSupabaseAdminClient();

    if (!adminClient) {
      return NextResponse.json({ error: 'Server misconfiguration: missing Supabase env vars.' }, { status: 500 });
    }

    const { data: targetProfile, error: targetProfileError } = await supabase
      .from('profiles')
      .select('id, church_id, role')
      .eq('id', profileId)
      .single();

    if (targetProfileError || !targetProfile) {
      return NextResponse.json({ error: 'Target profile not found.' }, { status: 404 });
    }

    if (targetProfile.church_id !== requesterProfile.church_id) {
      return NextResponse.json({ error: 'You can only update members from your church.' }, { status: 403 });
    }

    if (targetProfile.id === user.id) {
      return NextResponse.json({ error: 'You cannot change your own role.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = { role };

    if (typeof fullName === 'string') {
      updates.full_name = fullName.trim() || null;
    }

    if (typeof phone === 'string') {
      if (phone.trim() === '') {
        updates.phone = null;
      } else {
        const normalized = normalizePhone(phone);
        if (!normalized) {
          return NextResponse.json({ error: 'Enter a valid phone number, e.g. 08012345678.' }, { status: 400 });
        }
        updates.phone = normalized;
      }
    }

    const { error: updateError } = await adminClient
      .from('profiles')
      .update(updates)
      .eq('id', profileId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    if (role === 'dept_head' && departmentId) {
      await adminClient
        .from('departments')
        .update({ leader_id: profileId })
        .eq('id', departmentId)
        .eq('church_id', requesterProfile.church_id);
    }

    if (role !== 'dept_head') {
      await adminClient
        .from('departments')
        .update({ leader_id: null })
        .eq('leader_id', profileId)
        .eq('church_id', requesterProfile.church_id);
    }

    if (role !== 'deactivated' && targetProfile.role === 'deactivated') {
      const { error: unbanError } = await adminClient.auth.admin.updateUserById(profileId, {
        ban_duration: 'none',
      });

      if (unbanError) {
        return NextResponse.json({ error: unbanError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}