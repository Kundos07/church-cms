import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type DeleteBody = { userId: string; confirmName: string };

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as DeleteBody;

    if (!body?.userId || !body?.confirmName) {
      return NextResponse.json({ error: "userId and confirmName are required." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    const { data: caller } = await supabase
      .from("profiles")
      .select("role, church_id")
      .eq("id", user.id)
      .single();

    if (!caller || caller.role !== "admin") {
      return NextResponse.json({ error: "Only admins can delete team members." }, { status: 403 });
    }

    if (body.userId === user.id) {
      return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 });
    }

    const adminClient = createSupabaseAdminClient();
    if (!adminClient) {
      return NextResponse.json({ error: "Server is not configured for admin actions." }, { status: 500 });
    }

    const { data: target } = await adminClient
      .from("profiles")
      .select("id, full_name, role, church_id")
      .eq("id", body.userId)
      .single();

    if (!target || target.church_id !== caller.church_id) {
      return NextResponse.json({ error: "Team member not found." }, { status: 404 });
    }

    if (target.role !== "deactivated") {
      return NextResponse.json({ error: "Deactivate this person first, then delete." }, { status: 400 });
    }

    const expected = (target.full_name ?? "").trim() || "DELETE";
    if (expected.toLowerCase() !== body.confirmName.trim().toLowerCase()) {
      return NextResponse.json({ error: `Type "${expected}" to confirm.` }, { status: 400 });
    }

    const { error: authDeleteError } = await adminClient.auth.admin.deleteUser(body.userId);
    if (authDeleteError && !/not found/i.test(authDeleteError.message)) {
      return NextResponse.json({ error: authDeleteError.message }, { status: 500 });
    }

    // Removes the profile if deleting the login didn't already cascade to it
    const { error: profileDeleteError } = await adminClient.from("profiles").delete().eq("id", body.userId);
    if (profileDeleteError) {
      return NextResponse.json({ error: profileDeleteError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
