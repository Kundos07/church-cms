import { redirect } from "next/navigation";
import { DollarSign } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface GivingRow {
  id: string;
  category: string;
  amount: number;
  currency: string;
  payment_method: string | null;
  transaction_date: string;
}

export default async function MyGivingPage() {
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
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "member") {
    redirect("/dashboard");
  }

  const { data: records, error: recordsError } = await supabase
    .from("financial_transactions")
    .select("id, category, amount, currency, payment_method, transaction_date")
    .order("transaction_date", { ascending: false });

  if (recordsError) {
    redirect("/dashboard");
  }

  const givingList = (records ?? []) as GivingRow[];

  const totalGiven = givingList.reduce((sum, r) => sum + Number(r.amount), 0);

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(amount);
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">My Portal</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#252525]">My Giving</h1>
        <p className="mt-2 text-sm text-zinc-600">Your personal giving history.</p>
      </div>

      <div className="mb-6 rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50">
        <div className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400">Total Given</div>
        <div className="mt-2 text-3xl font-semibold text-[#252525]">{formatCurrency(totalGiven)}</div>
      </div>

      {givingList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <DollarSign size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No giving recorded yet</h2>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
          <table className="min-w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Category</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Method</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {givingList.map((record) => (
                <tr key={record.id}>
                  <td className="px-6 py-4 text-sm text-zinc-700">{formatDate(record.transaction_date)}</td>
                  <td className="px-6 py-4 text-sm text-zinc-700 capitalize">{record.category.replace("_", " ")}</td>
                  <td className="px-6 py-4 text-sm text-zinc-700 capitalize">{record.payment_method ?? "â€”"}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-emerald-700">{formatCurrency(Number(record.amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
