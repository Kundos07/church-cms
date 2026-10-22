import { redirect } from "next/navigation";
import { MessageSquare, Wallet, AlertTriangle } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface Transaction {
  id: string;
  kind: string;
  channel: string | null;
  units: number;
  balance_after: number;
  note: string | null;
  created_at: string;
}

const KIND_LABELS: Record<string, string> = {
  welcome: "Welcome credit",
  purchase: "Purchase",
  manual_credit: "Top-up",
  debit: "Sent",
  refund: "Refund",
};

export default async function MessagingUnitsPage() {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, church_id")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "admin" && profile.role !== "finance")) {
    redirect("/dashboard");
  }

  const { data: wallet } = await supabase
    .from("church_wallets")
    .select("balance, daily_unit_cap, low_balance_threshold")
    .eq("church_id", profile.church_id)
    .maybeSingle();

  const { data: rates } = await supabase.from("messaging_rates").select("channel, units_per_message");

  const { data: history } = await supabase
    .from("unit_transactions")
    .select("id, kind, channel, units, balance_after, note, created_at")
    .eq("church_id", profile.church_id)
    .order("created_at", { ascending: false })
    .limit(50);

  const transactions = (history ?? []) as Transaction[];
  const balance = wallet?.balance ?? 0;
  const isLow = wallet ? balance <= wallet.low_balance_threshold : true;

  const rateFor = (channel: string) => rates?.find((r) => r.channel === channel)?.units_per_message ?? 1;

  function formatDate(value: string) {
    return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Settings</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Messaging Units</h1>
        <p className="mt-2 text-sm text-zinc-600">Units pay for WhatsApp and SMS messages. Email is free.</p>
      </div>

      {isLow ? (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p className="text-sm">
            {balance === 0
              ? "You have no messaging units left. WhatsApp and SMS sending is paused until you top up."
              : "Your messaging units are running low. Top up soon so your broadcasts are not interrupted."}
          </p>
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-100 bg-white p-6 shadow">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#B65F4A]">
            <Wallet size={14} />
            Balance
          </div>
          <div className="mt-2 text-3xl font-semibold text-[#252525]">{balance.toLocaleString()}</div>
          <div className="text-xs text-zinc-500">units</div>
        </div>

        <div className="rounded-2xl border border-zinc-100 bg-white p-6 shadow">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
            <MessageSquare size={14} />
            Cost per message
          </div>
          <div className="mt-2 text-sm text-zinc-700">
            WhatsApp: <span className="font-semibold">{rateFor("whatsapp")}</span> unit
          </div>
          <div className="mt-1 text-sm text-zinc-700">
            SMS: <span className="font-semibold">{rateFor("sms")}</span> unit per segment
          </div>
          <div className="mt-2 text-xs text-zinc-500">
            A text over 160 characters (70 with emoji) uses more than one segment.
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-100 bg-white p-6 shadow">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">Daily limit</div>
          <div className="mt-2 text-3xl font-semibold text-[#252525]">
            {(wallet?.daily_unit_cap ?? 0).toLocaleString()}
          </div>
          <div className="text-xs text-zinc-500">units per day</div>
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-zinc-100 bg-white p-6 shadow">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-zinc-500">Buy units</h2>
        <p className="mt-2 text-sm text-zinc-600">
          To top up, contact KingdomOS support. Online purchase is coming soon. Failed messages are refunded
          automatically.
        </p>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
        <div className="px-6 pt-5 text-sm font-semibold uppercase tracking-[0.12em] text-zinc-500">Recent activity</div>
        {transactions.length === 0 ? (
          <p className="px-6 py-6 text-sm text-zinc-500">No activity yet.</p>
        ) : (
          <table className="mt-3 min-w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Date</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Type</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Channel</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Units</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {transactions.map((t) => {
                const isCredit = t.kind !== "debit";
                return (
                  <tr key={t.id}>
                    <td className="px-6 py-3 text-sm text-zinc-700">{formatDate(t.created_at)}</td>
                    <td className="px-6 py-3 text-sm text-zinc-900">{KIND_LABELS[t.kind] ?? t.kind}</td>
                    <td className="px-6 py-3 text-sm capitalize text-zinc-700">{t.channel ?? "—"}</td>
                    <td className={`px-6 py-3 text-sm font-semibold ${isCredit ? "text-emerald-700" : "text-red-700"}`}>
                      {isCredit ? "+" : "-"}
                      {t.units.toLocaleString()}
                    </td>
                    <td className="px-6 py-3 text-sm text-zinc-700">{t.balance_after.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
