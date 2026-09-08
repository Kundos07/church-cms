"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, CheckCircle, AlertCircle, Loader2, X } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface Member {
  id: string;
  full_name: string;
}

interface TransactionActionsProps {
  transactionId: string;
  currentType: string;
  currentCategory: string;
  currentMemberId: string | null;
  currentAmount: number;
  currentPaymentMethod: string | null;
  currentDate: string;
  currentDescription: string | null;
  members: Member[];
}

const INCOME_CATEGORIES = ["tithe", "offering", "special", "building_fund", "other"];
const EXPENSE_CATEGORIES = ["utilities", "salaries", "maintenance", "missions", "supplies", "other"];

export default function TransactionActions({
  transactionId,
  currentType,
  currentCategory,
  currentMemberId,
  currentAmount,
  currentPaymentMethod,
  currentDate,
  currentDescription,
  members,
}: TransactionActionsProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [transactionType, setTransactionType] = useState(currentType);
  const [category, setCategory] = useState(currentCategory);
  const [memberId, setMemberId] = useState(currentMemberId ?? "");
  const [amount, setAmount] = useState(String(currentAmount));
  const [paymentMethod, setPaymentMethod] = useState(currentPaymentMethod ?? "cash");
  const [transactionDate, setTransactionDate] = useState(currentDate);
  const [description, setDescription] = useState(currentDescription ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const categories = transactionType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function handleTypeChange(newType: string) {
    setTransactionType(newType);
    setCategory(newType === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    if (newType === "expense") setMemberId("");
  }

  async function handleSave() {
    setError(null);

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid amount.");
      return;
    }

    setIsSaving(true);

    try {
      const { error: updateError } = await supabaseBrowserClient
        .from("financial_transactions")
        .update({
          transaction_type: transactionType,
          category,
          member_id: transactionType === "income" ? memberId || null : null,
          amount: numericAmount,
          payment_method: paymentMethod || null,
          transaction_date: transactionDate,
          description: description || null,
        })
        .eq("id", transactionId);

      if (updateError) {
        throw updateError;
      }

      setIsEditing(false);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to update transaction.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteStep) {
      setDeleteStep(true);
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      const { error: deleteError } = await supabaseBrowserClient
        .from("financial_transactions")
        .delete()
        .eq("id", transactionId);

      if (deleteError) {
        throw deleteError;
      }

      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to delete transaction.");
      setDeleteStep(false);
    } finally {
      setIsDeleting(false);
    }
  }

  if (isEditing) {
    return (
      <div className="w-72 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        {error ? (
          <div className="flex items-center gap-1.5 text-xs text-red-600">
            <AlertCircle size={14} />
            {error}
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleTypeChange("income")}
            className={`rounded-lg border px-2 py-1.5 text-xs font-semibold ${
              transactionType === "income" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-zinc-200 bg-white text-zinc-600"
            }`}
          >
            Income
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("expense")}
            className={`rounded-lg border px-2 py-1.5 text-xs font-semibold ${
              transactionType === "expense" ? "border-red-600 bg-red-50 text-red-700" : "border-zinc-200 bg-white text-zinc-600"
            }`}
          >
            Expense
          </button>
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525] capitalize"
        >
          {categories.map((c) => (
            <option key={c} value={c}>{c.replace("_", " ")}</option>
          ))}
        </select>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount"
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        {transactionType === "income" ? (
          <select
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
          >
            <option value="">Anonymous</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.full_name}</option>
            ))}
          </select>
        ) : null}
        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        >
          <option value="cash">Cash</option>
          <option value="transfer">Bank Transfer</option>
          <option value="pos">POS</option>
          <option value="other">Other</option>
        </select>
        <input
          type="date"
          value={transactionDate}
          onChange={(e) => setTransactionDate(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Notes"
          rows={2}
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#252525] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="animate-spin" size={14} /> : <CheckCircle size={14} />}
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setTransactionType(currentType);
              setCategory(currentCategory);
              setMemberId(currentMemberId ?? "");
              setAmount(String(currentAmount));
              setPaymentMethod(currentPaymentMethod ?? "cash");
              setTransactionDate(currentDate);
              setDescription(currentDescription ?? "");
              setError(null);
            }}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600"
          >
            <X size={14} />
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
      >
        <Pencil size={13} />
        Edit
      </button>
      <button
        type="button"
        onClick={handleDelete}
        disabled={isDeleting}
        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
          deleteStep ? "bg-red-600 text-white" : "border border-red-200 text-red-600 hover:bg-red-50"
        }`}
      >
        {isDeleting ? <Loader2 className="animate-spin" size={13} /> : <Trash2 size={13} />}
        {deleteStep ? "Confirm?" : "Delete"}
      </button>
    </div>
  );
}
