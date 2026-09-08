"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, CheckCircle, AlertCircle, Loader2, X, ArrowRight } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface Member {
  id: string;
  full_name: string;
}

interface Staff {
  id: string;
  full_name: string;
}

interface CareActionsProps {
  recordId: string;
  currentType: string;
  currentTitle: string;
  currentDetails: string | null;
  currentStatus: string;
  currentMemberId: string | null;
  currentAssignedTo: string | null;
  currentDate: string;
  members: Member[];
  staff: Staff[];
}

const RECORD_TYPES = [
  { value: "prayer_request", label: "Prayer Request" },
  { value: "visitation", label: "Visitation" },
  { value: "counseling", label: "Counseling" },
  { value: "phone_call", label: "Phone Call" },
  { value: "other", label: "Other" },
];

const STATUS_FLOW: Record<string, string> = {
  new: "in_progress",
  in_progress: "resolved",
};

const STATUS_LABELS: Record<string, string> = {
  new: "Mark In Progress",
  in_progress: "Mark Resolved",
};

export default function CareActions({
  recordId,
  currentType,
  currentTitle,
  currentDetails,
  currentStatus,
  currentMemberId,
  currentAssignedTo,
  currentDate,
  members,
  staff,
}: CareActionsProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [recordType, setRecordType] = useState(currentType);
  const [title, setTitle] = useState(currentTitle);
  const [details, setDetails] = useState(currentDetails ?? "");
  const [memberId, setMemberId] = useState(currentMemberId ?? "");
  const [assignedTo, setAssignedTo] = useState(currentAssignedTo ?? "");
  const [careDate, setCareDate] = useState(currentDate);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleStatusAdvance() {
    const nextStatus = STATUS_FLOW[currentStatus];
    if (!nextStatus) return;

    setIsUpdatingStatus(true);
    setError(null);

    try {
      const { error: updateError } = await supabaseBrowserClient
        .from("care_records")
        .update({ status: nextStatus })
        .eq("id", recordId);

      if (updateError) throw updateError;

      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to update status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function handleSave() {
    setError(null);
    setIsSaving(true);

    try {
      const { error: updateError } = await supabaseBrowserClient
        .from("care_records")
        .update({
          record_type: recordType,
          title,
          details: details || null,
          member_id: memberId || null,
          assigned_to: assignedTo || null,
          care_date: careDate,
        })
        .eq("id", recordId);

      if (updateError) throw updateError;

      setIsEditing(false);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to update record.");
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
      const { error: deleteError } = await supabaseBrowserClient.from("care_records").delete().eq("id", recordId);

      if (deleteError) throw deleteError;

      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to delete record.");
      setDeleteStep(false);
    } finally {
      setIsDeleting(false);
    }
  }

  if (isEditing) {
    return (
      <div className="w-72 shrink-0 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        {error ? (
          <div className="flex items-center gap-1.5 text-xs text-red-600">
            <AlertCircle size={14} />
            {error}
          </div>
        ) : null}
        <select
          value={recordType}
          onChange={(e) => setRecordType(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        >
          {RECORD_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Details"
          rows={2}
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        <select
          value={memberId}
          onChange={(e) => setMemberId(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        >
          <option value="">Not linked</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.full_name}</option>
          ))}
        </select>
        <select
          value={assignedTo}
          onChange={(e) => setAssignedTo(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        >
          <option value="">Unassigned</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>{s.full_name}</option>
          ))}
        </select>
        <input
          type="date"
          value={careDate}
          onChange={(e) => setCareDate(e.target.value)}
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
              setRecordType(currentType);
              setTitle(currentTitle);
              setDetails(currentDetails ?? "");
              setMemberId(currentMemberId ?? "");
              setAssignedTo(currentAssignedTo ?? "");
              setCareDate(currentDate);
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
    <div className="flex shrink-0 flex-col items-end gap-2">
      {error ? (
        <div className="flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle size={14} />
          {error}
        </div>
      ) : null}
      {STATUS_FLOW[currentStatus] ? (
        <button
          type="button"
          onClick={handleStatusAdvance}
          disabled={isUpdatingStatus}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#B65F4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#9c4d3c] disabled:opacity-60"
        >
          {isUpdatingStatus ? <Loader2 className="animate-spin" size={13} /> : <ArrowRight size={13} />}
          {STATUS_LABELS[currentStatus]}
        </button>
      ) : null}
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
    </div>
  );
}
