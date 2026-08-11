import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type InviteBody = {
  memberId: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as InviteBody;

    if (!body?.memberId) {
      return NextResponse.json({ error: "memberId is required." }, { status: 400 });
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
      return NextResponse.json({ error: "Only admins can invite members to the portal." }, { status: 403 });
    }

    const { data: member, error: memberError } = await supabase
      .from("members")
      .select("id, full_name, email, church_id, profile_id")
      .eq("id", body.memberId)
      .single();

    if (memberError || !member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    if (member.profile_id) {
      return NextResponse.json({ error: "This member already has portal access." }, { status: 400 });
    }

    if (!member.email) {
      return NextResponse.json({ error: "This member has no email address on file." }, { status: 400 });
    }

    const adminClient = createSupabaseAdminClient();

    if (!adminClient) {
      return NextResponse.json({ error: "Server is not configured for admin actions." }, { status: 500 });
    }

    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
      member.email,
      {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?type=invite`,
      }
    );

    if (inviteError || !inviteData?.user) {
      return NextResponse.json({ error: inviteError?.message ?? "Failed to send invite." }, { status: 500 });
    }

    const { error: createProfileError } = await adminClient.from("profiles").insert([
      {
        id: inviteData.user.id,
        full_name: member.full_name,
        role: "member",
        church_id: member.church_id,
      },
    ]);

    if (createProfileError) {
      return NextResponse.json({ error: createProfileError.message }, { status: 500 });
    }

    const { data: linkData, error: linkError } = await adminClient
      .from("members")
      .update({ profile_id: inviteData.user.id })
      .eq("id", member.id)
      .select();

    if (linkError) {
      return NextResponse.json({ error: linkError.message }, { status: 500 });
    }

    if (!linkData || linkData.length === 0) {
      return NextResponse.json({ error: "Failed to link member record — no matching member found." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}