import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type Channel = "sms" | "whatsapp";

type ReserveResult =
  | { ok: true; balance: number }
  | { ok: false; status: number; error: string };

// SMS is billed per segment: 160 characters, or 70 if the text contains emoji or special characters.
export function countSmsSegments(message: string): number {
  if (message.length === 0) return 1;
  const isUnicode = /[^\x00-\x7F]/.test(message);
  const single = isUnicode ? 70 : 160;
  const multi = isUnicode ? 67 : 153;
  return message.length <= single ? 1 : Math.ceil(message.length / multi);
}

export async function getUnitsPerRecipient(channel: Channel, message: string): Promise<number> {
  let rate = 1;
  const admin = createSupabaseAdminClient();

  if (admin) {
    const { data } = await admin
      .from("messaging_rates")
      .select("units_per_message")
      .eq("channel", channel)
      .maybeSingle();
    if (data?.units_per_message) rate = data.units_per_message;
  }

  return channel === "sms" ? rate * countSmsSegments(message) : rate;
}

export async function reserveUnits(
  churchId: string,
  channel: Channel,
  units: number,
  note: string
): Promise<ReserveResult> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { ok: false, status: 500, error: "Server is not configured for messaging units." };
  }

  const { data, error } = await admin.rpc("reserve_units", {
    p_church_id: churchId,
    p_channel: channel,
    p_units: units,
    p_note: note,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("INSUFFICIENT_UNITS")) {
      return { ok: false, status: 402, error: "Not enough messaging units. Please top up and try again." };
    }
    if (message.includes("DAILY_CAP_REACHED")) {
      return { ok: false, status: 429, error: "Your church has reached today's sending limit. Try again tomorrow or contact support." };
    }
    if (message.includes("NO_WALLET")) {
      return { ok: false, status: 400, error: "No messaging wallet found for your church. Please contact support." };
    }
    return { ok: false, status: 500, error: "Could not reserve messaging units." };
  }

  return { ok: true, balance: data as number };
}

export async function refundUnits(
  churchId: string,
  channel: Channel,
  units: number,
  note: string
): Promise<void> {
  if (units <= 0) return;
  const admin = createSupabaseAdminClient();
  if (!admin) return;

  const { error } = await admin.rpc("refund_units", {
    p_church_id: churchId,
    p_channel: channel,
    p_units: units,
    p_note: note,
  });

  if (error) {
    console.error("Failed to refund units:", error.message);
  }
}
