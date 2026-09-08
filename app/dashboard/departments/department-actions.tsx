"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, CheckCircle, AlertCircle, Loader2, X } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface TeamMember {
  id: string;
  full_name: string;
}

interface DepartmentActionsProps {
  departmentId: string;
  currentName: string;
  currentLeaderId: string | null;
  teamMembers: TeamMember[];
}

export default function DepartmentActions({
  departmentId,
  currentName,
  currentLeaderId,
  teamMembers,
}: DepartmentActionsProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(currentName);
  const [leaderId, setLeaderId] = useState(currentLeaderId ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleSave() {
    setError(null);
    setIsSaving(true);

    try {
      const { error: updateError } = await supabaseBrowserClient
        .from("departments")
        .update({ name, leader_id: leaderId || null })
        .eq("id", departmentId);

      if (updateError) {
        throw updateError;
      }

      setIsEditing(false);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to update department.");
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
        .from("departments")
        .delete()
        .eq("id", departmentId);

      if (deleteError) {
        throw deleteError;
      }

      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to delete department.");
      setDeleteStep(false);
    } finally {
      setIsDeleting(false);
    }
  }

  if (isEditing) {
    return (
      <div className="space-y-2">
        {error ? (
          <div className="flex items-center gap-1.5 text-xs text-red-600">
            <AlertCircle size={14} />
            {error}
          </div>
        ) : null}
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        <select
          value={leaderId}
          onChange={(event) => setLeaderId(event.target.value)}
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        >
          <option value="">No leader assigned</option>
          {teamMembers.map((member) => (
            <option key={member.id} value={member.id}>{member.full_name}</option>
          ))}
        </select>
        <div className="flex gap-2">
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
              setName(currentName);
              setLeaderId(currentLeaderId ?? "");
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
      {error ? (
        <div className="flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle size={14} />
          {error}
        </div>
      ) : null}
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
