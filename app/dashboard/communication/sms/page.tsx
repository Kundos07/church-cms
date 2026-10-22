"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  AlertCircle,
  Loader2,
  MessageSquare,
  Users,
  Briefcase,
} from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

type Department = { id: string; name: string };
type UnitsPreview = {
  recipientCount: number;
  unitsPerRecipient: number;
  totalUnits: number;
  balance: number;
  canSend: boolean;
};
type SmsPayload = {
  message: string;
  filters?: {
    department_id?: string;
    status?: string;
    flagged?: boolean;
  };
  dryRun?: boolean;
};

export default function SmsBroadcastPage() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [charCount, setCharCount] = useState(0);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState<UnitsPreview | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => setCharCount(message.length), [message]);

  useEffect(() => {
    async function init() {
      const { data: userData, error: userError } = await supabaseBrowserClient.auth.getUser();
      if (userError || !userData?.user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabaseBrowserClient
        .from("profiles")
        .select("role, church_id")
        .eq("id", userData.user.id)
        .single();

      if (!profile) {
        router.push("/dashboard");
        return;
      }

      if (profile.role === "member") {
        router.push("/dashboard");
        return;
      }
      if (profile.role === "finance") {
        router.push('/dashboard');
        return;
      }
      if (profile.role !== "admin") {
        router.push("/dashboard");
        return;
      }

      const { data: deps } = await supabaseBrowserClient
        .from("departments")
        .select("id, name")
        .eq("church_id", profile.church_id)
        .order("name", { ascending: true });

      setDepartments(deps ?? []);
    }

    init();
  }, [router]);

  function resetAlerts() {
    setSuccessMsg(null);
    setErrorMsg(null);
  }

  function buildPayload(dryRun = false): SmsPayload {
    const filters: SmsPayload["filters"] = {};
    if (selectedDepartment) filters.department_id = selectedDepartment;
    if (status) filters.status = status;
    if (flaggedOnly) filters.flagged = true;

    const payload: SmsPayload = { message: message.trim() };
    if (Object.keys(filters).length) payload.filters = filters;
    if (dryRun) payload.dryRun = true;
    return payload;
  }

  async function loadPreview() {
    resetAlerts();
    setPreviewLoading(true);
    setPreview(null);

    try {
      const res = await fetch("/api/communication/sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload(true)),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error ?? "Failed to preview SMS broadcast");
      }

      setPreview({
        recipientCount: data.recipientCount,
        unitsPerRecipient: data.unitsPerRecipient,
        totalUnits: data.totalUnits,
        balance: data.balance,
        canSend: data.canSend,
      });
      setShowReview(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function sendSmsBroadcast() {
    resetAlerts();
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/communication/sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error ?? "Failed to send SMS broadcast");
      }

      let successText = `SMS sent to ${data.recipientCount} member${data.recipientCount === 1 ? "" : "s"}`;
      if (data.failedCount > 0) {
        successText += ` (${data.failedCount} failed to send)`;
      }
      setSuccessMsg(successText);
      setMessage("");
      setShowReview(false);
      setPreview(null);
    } catch (err: any) {
      setErrorMsg(err?.message ?? "An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6 rounded-2xl bg-white p-6 shadow-xl shadow-zinc-200/50 border border-zinc-100">
        <h1 className="text-3xl font-semibold text-[#252525]">Send SMS</h1>
        <p className="mt-2 text-sm text-zinc-600">Text groups of members by department, status, or flagged attendance.</p>
      </div>

      <div className="rounded-2xl bg-white p-8 shadow-xl shadow-zinc-200/50 border border-zinc-100">
        {errorMsg ? (
          <div className="rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2 mb-4">
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {successMsg ? (
          <div className="rounded-md bg-emerald-50 border border-emerald-100 p-3 text-emerald-700 flex items-center gap-2 mb-4">
            <CheckCircle size={18} />
            <span>{successMsg}</span>
          </div>
        ) : null}

        <div className="space-y-4">
          <div>
            <label htmlFor="message" className="sr-only">Message</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-start pl-3 pt-3 text-zinc-400">
                <MessageSquare size={18} />
              </span>
              <textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={showReview}
                required
                placeholder="Write your text message here"
                rows={5}
                maxLength={480}
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-12 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
              <span>{charCount} characters</span>
              <span>{charCount > 160 ? `Will send as ${Math.ceil(charCount / 153)} SMS segments` : "1 SMS segment"}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-100 bg-white p-4">
            <div className="text-sm font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-3">Send to</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="sr-only">Department</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                    <Briefcase size={18} />
                  </span>
                  <select
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    disabled={showReview}
                    className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
                  >
                    <option value="">All departments</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="sr-only">Status</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                    <Users size={18} />
                  </span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    disabled={showReview}
                    className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
                  >
                    <option value="">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} disabled={showReview} className="rounded text-[#B65F4A]" />
                <span className="text-sm text-zinc-700">Only send to flagged members (3+ missed services)</span>
              </label>
            </div>
          </div>

          {!showReview ? (
            <div className="pt-2">
              <button
                type="button"
                onClick={loadPreview}
                disabled={!message.trim() || previewLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#B65F4A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#9c4d3c] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {previewLoading ? <Loader2 className="animate-spin" size={18} /> : null}
                {previewLoading ? "Loading preview..." : "Review & Send"}
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-zinc-100 bg-white p-4">
                <div className="text-sm font-medium text-zinc-700 mb-2">Review message</div>
                <div className="whitespace-pre-wrap text-sm text-zinc-900">{message}</div>
                <div className="mt-3 text-xs text-zinc-500">
                  <div>Department: {selectedDepartment ? (departments.find(d => d.id === selectedDepartment)?.name ?? "â€”") : "All departments"}</div>
                  <div>Status: {status || "All statuses"}</div>
                  <div>Flagged only: {flaggedOnly ? "Yes" : "No"}</div>
                </div>
              </div>

              {preview ? (
                <div className="rounded-2xl border border-zinc-100 bg-white p-4 text-sm text-zinc-700">
                  <div>Recipients: {preview.recipientCount}</div>
                  <div>Cost: {preview.totalUnits} units ({preview.unitsPerRecipient} per message)</div>
                  {preview.canSend ? (
                    <div>Your balance: {preview.balance} units, {preview.balance - preview.totalUnits} after sending</div>
                  ) : (
                    <div className="mt-2 font-medium text-red-700">
                      Not enough units. You need {preview.totalUnits - preview.balance} more.
                    </div>
                  )}
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => { setShowReview(false); setPreview(null); resetAlerts(); }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors disabled:opacity-60"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={sendSmsBroadcast}
                  disabled={isSubmitting || !preview?.canSend}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white hover:bg-[#9c4d3c] transition-colors disabled:opacity-60"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : <MessageSquare size={18} />}
                  <span>{isSubmitting ? "Sendingâ€¦" : "Send SMS"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
