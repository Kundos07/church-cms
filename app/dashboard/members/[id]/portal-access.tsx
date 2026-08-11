"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

interface PortalAccessProps {
  memberId: string;
  hasPortalAccess: boolean;
  hasEmail: boolean;
}

export default function PortalAccess({ memberId, hasPortalAccess, hasEmail }: PortalAccessProps) {
  const router = useRouter();
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleInvite() {
    setError(null);
    setIsInviting(true);

    try {
      const res = await fetch("/api/members/invite-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error ?? "Failed to send invite.");
      }

      setSuccess(true);
      router.refresh();
    } catch (err: any) {
      setError(err?.message ?? "An error occurred.");
    } finally {
      setIsInviting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50">
      <h2 className="text-lg font-semibold text-[#1F3A5F] mb-1">Portal Access</h2>
      <p className="text-sm text-zinc-600 mb-4">Let this member log in to view their own attendance, giving, and submit prayer requests.</p>

      {error ? (
        <div className="mb-4 rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {hasPortalAccess || success ? (
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-700">
          <CheckCircle size={16} />
          Portal access active
        </div>
      ) : !hasEmail ? (
        <div className="text-sm text-zinc-500">Add an email address to this member first to enable portal invites.</div>
      ) : (
        <button
          type="button"
          onClick={handleInvite}
          disabled={isInviting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1F3A5F] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#183149] disabled:opacity-60"
        >
          {isInviting ? <Loader2 className="animate-spin" size={18} /> : <Mail size={18} />}
          <span>{isInviting ? "Sending invite…" : "Invite to Portal"}</span>
        </button>
      )}
    </div>
  );
}