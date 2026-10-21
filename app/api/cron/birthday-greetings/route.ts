import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";

export async function GET(request: Request) {
  try {
    // Verify this request is genuinely from Vercel Cron, not a random public hit
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = createSupabaseAdminClient();

    if (!adminClient) {
      return NextResponse.json({ error: "Server not configured." }, { status: 500 });
    }

    // Find today's birthdays and anniversaries across ALL churches (multi-tenant)
    const { data: matches, error: queryError } = await adminClient.rpc("get_todays_celebrations");

    if (queryError) {
      console.error("Failed to query celebrations:", queryError.message);
      return NextResponse.json({ error: queryError.message }, { status: 500 });
    }

    const celebrations = matches ?? [];

    if (celebrations.length === 0) {
      return NextResponse.json({ success: true, sentCount: 0, message: "No celebrations today." });
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const whatsappFromNumber = process.env.TWILIO_WHATSAPP_FROM_NUMBER;

    if (!accountSid || !authToken || !whatsappFromNumber) {
      return NextResponse.json({ error: "WhatsApp is not configured." }, { status: 500 });
    }

    const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

    let sentCount = 0;
    const failed: string[] = [];

    for (const person of celebrations) {
      const phone = normalizePhone(person.phone);
      if (phone === null) continue;

      const message =
        person.occasion === "birthday"
          ? `Happy Birthday, ${person.full_name}! 🎉 Wishing you God's richest blessings on your special day.`
          : `Happy Anniversary, ${person.full_name}! 🎉 Wishing you continued love and God's blessings.`;

      try {
        const params = new URLSearchParams();
        params.append("From", `whatsapp:${whatsappFromNumber}`);
        params.append("To", `whatsapp:${phone}`);
        params.append("Body", message);

        const res = await fetch(twilioUrl, {
          method: "POST",
          headers: {
            "Authorization": `Basic ${basicAuth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        });

        if (res.ok) {
          sentCount += 1;
        } else {
          failed.push(phone);
        }
      } catch {
        failed.push(phone);
      }
    }

    return NextResponse.json({ success: true, sentCount, failedCount: failed.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}