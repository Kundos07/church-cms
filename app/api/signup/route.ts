import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const { churchName, adminName, email, password, phone } = await request.json();

    if (!churchName || !adminName || !email || !password) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
    }

    const supabaseAdminClient = createSupabaseAdminClient();

    if (!supabaseAdminClient) {
      return NextResponse.json({ error: 'Server misconfiguration: missing SUPABASE env vars.' }, { status: 500 });
    }

    const { data: userData, error: userError } = await supabaseAdminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (userError || !userData?.user) {
      return NextResponse.json({ error: userError?.message ?? 'Failed to create user.' }, { status: 400 });
    }

    const userId = userData.user.id;

    const { data: churchData, error: churchError } = await supabaseAdminClient
      .from('churches')
      .insert([{ name: churchName }])
      .select('id')
      .single();

    if (churchError || !churchData?.id) {
      await supabaseAdminClient.auth.admin.deleteUser(userId).catch(() => {});
      return NextResponse.json({ error: churchError?.message ?? 'Failed to create church.' }, { status: 400 });
    }

    const { error: profileError } = await supabaseAdminClient.from('profiles').insert([
      { id: userId, church_id: churchData.id, full_name: adminName, role: 'admin', phone: phone },
    ]);

    if (profileError) {
      await supabaseAdminClient.auth.admin.deleteUser(userId).catch(() => {});
      await supabaseAdminClient.from('departments').insert([
    { church_id: churchData.id, name: 'Congregation' },
  ]);
      return NextResponse.json({ error: profileError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    // Ensure we return JSON on any unexpected error to avoid HTML error pages
    const message = err instanceof Error ? err.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
