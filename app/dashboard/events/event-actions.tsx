"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, CheckCircle, AlertCircle, Loader2, X } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface Department {
  id: string;
  name: string;
}

interface EventActionsProps {
  eventId: string;
  currentTitle: string;
  currentDescription: string | null;
  currentLocation: string | null;
  currentDate: string;
  currentTime: string | null;
  currentDepartmentId: string | null;
  departments: Department[];
}

export default function EventActions({
  eventId,
  currentTitle,
  currentDescription,
  currentLocation,
  currentDate,
  currentTime,
  currentDepartmentId,
  departments,
}: EventActionsProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(currentTitle);
  const [description, setDescription] = useState(currentDescription ?? "");
  const [location, setLocation] = useState(currentLocation ?? "");
  const [eventDate, setEventDate] = useState(currentDate);
  const [eventTime, setEventTime] = useState(currentTime ?? "");
  const [departmentId, setDepartmentId] = useState(currentDepartmentId ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleSave() {
    setError(null);
    setIsSaving(true);

    try {
      const { error: updateError } = await supabaseBrowserClient
        .from("events")
        .update({
          title,
          description: description || null,
          location: location || null,
          event_date: eventDate,
          event_time: eventTime || null,
          department_id: departmentId || null,
        })
        .eq("id", eventId);

      if (updateError) {
        throw updateError;
      }

      setIsEditing(false);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to update event.");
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
      const { error: deleteError } = await supabaseBrowserClient.from("events").delete().eq("id", eventId);

      if (deleteError) {
        throw deleteError;
      }

      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to delete event.");
      setDeleteStep(false);
    } finally {
      setIsDeleting(false);
    }
  }

  if (isEditing) {
    return (
      <div className="w-full max-w-sm space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        {error ? (
          <div className="flex items-center gap-1.5 text-xs text-red-600">
            <AlertCircle size={14} />
            {error}
          </div>
        ) : null}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          rows={2}
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
          />
          <input
            type="time"
            value={eventTime}
            onChange={(e) => setEventTime(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
          />
        </div>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location"
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        />
        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#252525]"
        >
          <option value="">Church-wide</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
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
              setTitle(currentTitle);
              setDescription(currentDescription ?? "");
              setLocation(currentLocation ?? "");
              setEventDate(currentDate);
              setEventTime(currentTime ?? "");
              setDepartmentId(currentDepartmentId ?? "");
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
    <div className="flex shrink-0 items-center gap-2">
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
