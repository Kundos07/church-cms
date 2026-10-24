import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isPlatformAdmin } from "@/lib/platform";
import AddUnitsForm from "./add-units-form";

interface Church {
  id: string;
  name: string;
}

interface Wallet {
  church_id: string;
  balance: number;
  daily_unit_cap: number;
}

interface Tx {
  church_id: string;
  kind: string;
  units: number;
}

function getThirtyDaysAgo() {
  return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
}

export default async function PlatformPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  if (!(await isPlatformAdmin(user.id))) {
    redirect("/dashboard");
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    redirect("/dashboard");
  }

  const { data: churches } = await admin.from("churches").select("id, name").order("name", { ascending: true });
  const { data: wallets } = await admin.from("church_wallets").select("church_id, balance, daily_unit_cap");

  const since = getThirtyDaysAgo();
  const { data: recent } = await admin
    .from("unit_transactions")
    .select("church_id, kind, units")
    .in("kind", ["debit", "refund"])
    .gte("created_at", since);

  const walletMap = new Map<string, Wallet>();
  ((wallets ?? []) as Wallet[]).forEach((w) => walletMap.set(w.church_id, w));

  const usedMap = new Map<string, number>();
  ((recent ?? []) as Tx[]).forEach((t) => {
    const delta = t.kind === "debit" ? t.units : -t.units;
    usedMap.set(t.church_id, (usedMap.get(t.church_id) ?? 0) + delta);
  });

  const churchList = (churches ?? []) as Church[];
  const totalBalance = churchList.reduce((sum, c) => sum + (walletMap.get(c.id)?.balance ?? 0), 0);

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">KingdomOS platform</div>
          <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Churches &amp; Messaging Units</h1>
          <p className="mt-2 text-sm text-zinc-600">
            {churchList.length} churches. {totalBalance.toLocaleString()} units held in total.
          </p>
        </div>

        <div className="overflow-x-auto rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
          <table className="min-w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Church</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Balance</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Used (30 days)</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Add units</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {churchList.map((church) => {
                const wallet = walletMap.get(church.id);
                return (
                  <tr key={church.id}>
                    <td className="px-6 py-4 text-sm font-medium text-zinc-900">{church.name}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-[#252525]">
                      {wallet ? wallet.balance.toLocaleString() : "No wallet"}
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-700">{(usedMap.get(church.id) ?? 0).toLocaleString()}</td>
                    <td className="px-6 py-4">
                      {wallet ? <AddUnitsForm churchId={church.id} churchName={church.name} /> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
