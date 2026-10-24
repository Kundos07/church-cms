"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";

export default function AddUnitsForm({ churchId, churchName }: { churchId: string; churchName: string }) {
  const router = useRouter();
  const [units, setUnits] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleAdd() {
    const amount = Number(units);
    if (!Number.isInteger(amount) || amount < 1) {
      setMessage("Enter a whole number.");
      setIsError(true);
      return;
    }

    if (!window.confirm(`Add ${amount.toLocaleString()} units to ${churchName}?`)) return;

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/platform/add-units", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ churchId, units: amount, note }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Could not add units.");
      }

      setUnits("");
      setNote("");
      setMessage(`Added. New balance: ${Number(data.balance).toLocaleString()}`);
      setIsError(false);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not add units.");
      setIsError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          min="1"
          value={units}
          onChange={(e) => setUnits(e.target.value)}
          placeholder="Units"
          className="w-24 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-[#252525]"
        />
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (e.g. bank transfer ref)"
          className="w-48 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-[#252525]"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={loading || !units}
          className="inline-flex items-center gap-1 rounded-lg bg-[#B65F4A] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add
        </button>
      </div>
      {message ? <p className={`text-xs ${isError ? "text-red-600" : "text-emerald-600"}`}>{message}</p> : null}
    </div>
  );
}
