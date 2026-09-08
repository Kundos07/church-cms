import { redirect } from "next/navigation";
import { DollarSign, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import TransactionForm from "./transaction-form";
import TransactionActions from "./transaction-actions";

interface TransactionRecord {
  id: string;
  transaction_type: string;
  category: string;
  member_id: string | null;
  amount: number;
  currency: string;
  payment_method: string | null;
  transaction_date: string;
  description: string | null;
  members: { full_name: string } | null;
}

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const supabase = await createSupabaseServerClient();
  const resolvedSearchParams = await searchParams;
  const typeFilter = resolvedSearchParams.type ?? "";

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

  if (profile?.role === "member") {
    redirect("/dashboard");
  }

  if (profile?.role !== "admin" && profile?.role !== "finance") {
    redirect("/dashboard");
  }

  const { data: transactions, error: transactionsError } = await supabase
    .from("financial_transactions")
    .select("id, transaction_type, category, member_id, amount, currency, payment_method, transaction_date, description, members(full_name)")
    .order("transaction_date", { ascending: false });

  if (transactionsError) {
    redirect("/dashboard");
  }

  const transactionList = (transactions ?? []) as unknown as TransactionRecord[];

  const totalIncome = transactionList
    .filter((t) => t.transaction_type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpense = transactionList
    .filter((t) => t.transaction_type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const netBalance = totalIncome - totalExpense;

  const visibleTransactions = typeFilter
    ? transactionList.filter((t) => t.transaction_type === typeFilter)
    : transactionList;

  const { data: members } = await supabase
    .from("members")
    .select("id, full_name")
    .order("full_name", { ascending: true });

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(amount);
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Finance</div>
          <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Giving & Expenses</h1>
          <p className="mt-2 text-sm text-zinc-600">Track church income and expenses.</p>
        </div>
        <TransactionForm members={members ?? []} />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-100 bg-white p-5 shadow-xl shadow-zinc-200/50">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-600">
            <TrendingUp size={14} />
            Total Income
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#252525]">{formatCurrency(totalIncome)}</div>
        </div>
        <div className="rounded-2xl border border-zinc-100 bg-white p-5 shadow-xl shadow-zinc-200/50">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-red-600">
            <TrendingDown size={14} />
            Total Expenses
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#252525]">{formatCurrency(totalExpense)}</div>
        </div>
        <div className="rounded-2xl border border-zinc-100 bg-white p-5 shadow-xl shadow-zinc-200/50">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#B65F4A]">
            <Wallet size={14} />
            Net Balance
          </div>
          <div className={`mt-2 text-2xl font-semibold ${netBalance >= 0 ? "text-[#252525]" : "text-red-600"}`}>
            {formatCurrency(netBalance)}
          </div>
        </div>
      </div>

      <div className="mb-4 flex gap-2">
        <a
          href="/dashboard/finance"
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            !typeFilter
              ? "bg-[#252525] text-white"
              : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          All
        </a>
        <a
          href="/dashboard/finance?type=income"
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            typeFilter === "income"
              ? "bg-emerald-600 text-white"
              : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          Income
        </a>
        <a
          href="/dashboard/finance?type=expense"
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            typeFilter === "expense"
              ? "bg-red-600 text-white"
              : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          Expenses
        </a>
      </div>

      {visibleTransactions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <DollarSign size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No transactions yet</h2>
          <p className="mt-2 text-sm text-zinc-600">Record your first income or expense using the button above.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
          <table className="min-w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Type</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Category</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Member</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Amount</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {visibleTransactions.map((t) => (
                <tr key={t.id} className="hover:bg-zinc-50">
                  <td className="px-6 py-4 text-sm text-zinc-700">{formatDate(t.transaction_date)}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        t.transaction_type === "income" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                      }`}
                    >
                      {t.transaction_type === "income" ? "Income" : "Expense"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-700 capitalize">{t.category.replace("_", " ")}</td>
                  <td className="px-6 py-4 text-sm text-zinc-700">{t.members?.full_name ?? "â€”"}</td>
                  <td className={`px-6 py-4 text-sm font-semibold ${t.transaction_type === "income" ? "text-emerald-700" : "text-red-700"}`}>
                    {t.transaction_type === "income" ? "+" : "-"}{formatCurrency(Number(t.amount))}
                  </td>
                  <td className="px-6 py-4">
                    <TransactionActions
                      transactionId={t.id}
                      currentType={t.transaction_type}
                      currentCategory={t.category}
                      currentMemberId={t.member_id}
                      currentAmount={t.amount}
                      currentPaymentMethod={t.payment_method}
                      currentDate={t.transaction_date}
                      currentDescription={t.description}
                      members={members ?? []}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
