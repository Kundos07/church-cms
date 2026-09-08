"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DollarSign, Calendar, User, FileText, CheckCircle, AlertCircle, Loader2, Plus, X } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface Member {
  id: string;
  full_name: string;
}

interface TransactionFormProps {
  members: Member[];
}

const INCOME_CATEGORIES = ["tithe", "offering", "special", "building_fund", "other"];
const EXPENSE_CATEGORIES = ["utilities", "salaries", "maintenance", "missions", "supplies", "other"];

export default function TransactionForm({ members }: TransactionFormProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [transactionType, setTransactionType] = useState("income");
  const [category, setCategory] = useState("tithe");
  const [memberId, setMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [transactionDate, setTransactionDate] = useState("");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = transactionType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function handleTypeChange(newType: string) {
    setTransactionType(newType);
    setCategory(newType === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    if (newType === "expense") setMemberId("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    setIsLoading(true);

    try {
      const {
        data: { user },
      } = await supabaseBrowserClient.auth.getUser();

      const { error: insertError } = await supabaseBrowserClient.from("financial_transactions").insert([
        {
          transaction_type: transactionType,
          category,
          member_id: transactionType === "income" ? memberId || null : null,
          amount: numericAmount,
          payment_method: paymentMethod || null,
          transaction_date: transactionDate,
          description: description || null,
          recorded_by: user?.id ?? null,
        },
      ]);

      if (insertError) {
        throw insertError;
      }

      setTransactionType("income");
      setCategory("tithe");
      setMemberId("");
      setAmount("");
      setPaymentMethod("cash");
      setTransactionDate("");
      setDescription("");
      setIsOpen(false);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to record transaction.");
    } finally {
      setIsLoading(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c]"
      >
        <Plus size={16} />
        Record Transaction
      </button>
    );
  }

  return (
    <div className="mb-6 rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50 w-full">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#252525]">Record Transaction</h2>
        <button type="button" onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-zinc-600">
          <X size={18} />
        </button>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {error ? (
          <div className="rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleTypeChange("income")}
            className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
              transactionType === "income"
                ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            Income
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("expense")}
            className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
              transactionType === "expense"
                ? "border-red-600 bg-red-50 text-red-700"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            Expense
          </button>
        </div>

        <div>
          <label htmlFor="category" className="block text-sm font-medium text-zinc-700 mb-2">Category</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525] capitalize"
          >
            {categories.map((c) => (
              <option key={c} value={c} className="capitalize">{c.replace("_", " ")}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="amount" className="sr-only">Amount</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
              <DollarSign size={18} />
            </span>
            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              placeholder="Amount (â‚¦)"
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        {transactionType === "income" ? (
          <div>
            <label htmlFor="member" className="sr-only">Member</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <User size={18} />
              </span>
              <select
                id="member"
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              >
                <option value="">Anonymous / not specified</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.full_name}</option>
                ))}
              </select>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="paymentMethod" className="block text-sm font-medium text-zinc-700 mb-2">Payment method</label>
            <select
              id="paymentMethod"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            >
              <option value="cash">Cash</option>
              <option value="transfer">Bank Transfer</option>
              <option value="pos">POS</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="transactionDate" className="block text-sm font-medium text-zinc-700 mb-2">Date</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Calendar size={18} />
              </span>
              <input
                id="transactionDate"
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                required
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="description" className="sr-only">Notes</label>
          <div className="relative">
            <span className="absolute left-0 top-3 flex pl-3 pt-1 text-zinc-400">
              <FileText size={18} />
            </span>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes (optional)"
              rows={2}
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
          <span>{isLoading ? "Recordingâ€¦" : "Record Transaction"}</span>
        </button>
      </form>
    </div>
  );
}
