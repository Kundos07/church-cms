import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isPlatformAdmin } from "@/lib/platform";

type Body = { churchId: string; units: number; note?: string };

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;

    const units = Number(body?.units);
    if (!body?.churchId || !Number.isInteger(units) || units < 1 || units > 100000) {
      return NextResponse.json({ error: "Enter a whole number of units between 1 and 100,000." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    if (!(await isPlatformAdmin(user.id))) {
      return NextResponse.json({ error: "Not allowed." }, { status: 403 });
    }

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Server is not configured." }, { status: 500 });
    }

    const note = (body.note ?? "").trim().slice(0, 200) || "Manual top-up";

    const { data, error } = await admin.rpc("add_units", {
      p_church_id: body.churchId,
      p_units: units,
      p_kind: "manual_credit",
      p_note: note,
      p_created_by: user.id,
    });

    if (error) {
      if (error.message.includes("NO_WALLET")) {
        return NextResponse.json({ error: "That church has no wallet." }, { status: 404 });
      }
      return NextResponse.json({ error: "Could not add units." }, { status: 500 });
    }

    return NextResponse.json({ success: true, balance: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
