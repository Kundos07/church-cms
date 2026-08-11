import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const { profileId } = await request.json();

    if (!profileId) {
      return NextResponse.json({ error: 'Profile ID is required.' }, { status: 400 });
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
      return NextResponse.json({ error: 'Only admins can remove team members.' }, { status: 403 });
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
      return NextResponse.json({ error: 'You can only remove members from your church.' }, { status: 403 });
    }

    if (targetProfile.id === user.id) {
      return NextResponse.json({ error: 'You cannot remove yourself.' }, { status: 400 });
    }

    const { error: profileUpdateError } = await adminClient
      .from('profiles')
      .update({ role: 'deactivated' })
      .eq('id', profileId);

    if (profileUpdateError) {
      return NextResponse.json({ error: profileUpdateError.message }, { status: 400 });
    }

    const { error: banError } = await adminClient.auth.admin.updateUserById(profileId, {
      ban_duration: '876000h',
    });

    if (banError) {
      return NextResponse.json({ error: banError.message }, { status: 400 });
    }

    const { error: clearLeaderError } = await adminClient
      .from('departments')
      .update({ leader_id: null })
      .eq('leader_id', profileId)
      .eq('church_id', requesterProfile.church_id);

    if (clearLeaderError) {
      return NextResponse.json({ error: clearLeaderError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
