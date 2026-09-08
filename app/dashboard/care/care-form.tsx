"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HeartHandshake, User, Calendar, FileText, CheckCircle, AlertCircle, Loader2, Plus, X } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface Member {
  id: string;
  full_name: string;
}

interface Staff {
  id: string;
  full_name: string;
}

interface CareFormProps {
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

export default function CareForm({ members, staff }: CareFormProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [recordType, setRecordType] = useState("prayer_request");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [memberId, setMemberId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [careDate, setCareDate] = useState(new Date().toISOString().split("T")[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const {
        data: { user },
      } = await supabaseBrowserClient.auth.getUser();

      const { error: insertError } = await supabaseBrowserClient.from("care_records").insert([
        {
          record_type: recordType,
          title,
          details: details || null,
          member_id: memberId || null,
          assigned_to: assignedTo || null,
          care_date: careDate,
          status: "new",
          recorded_by: user?.id ?? null,
        },
      ]);

      if (insertError) {
        throw insertError;
      }

      setRecordType("prayer_request");
      setTitle("");
      setDetails("");
      setMemberId("");
      setAssignedTo("");
      setCareDate(new Date().toISOString().split("T")[0]);
      setIsOpen(false);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to create record.");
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
        New Record
      </button>
    );
  }

  return (
    <div className="mb-6 rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50 w-full">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#252525]">New Care Record</h2>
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

        <div>
          <label htmlFor="recordType" className="block text-sm font-medium text-zinc-700 mb-2">Type</label>
          <select
            id="recordType"
            value={recordType}
            onChange={(e) => setRecordType(e.target.value)}
            className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
          >
            {RECORD_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="title" className="sr-only">Title</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
              <HeartHandshake size={18} />
            </span>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Short title (e.g. 'Prayer for healing')"
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="details" className="sr-only">Details</label>
          <div className="relative">
            <span className="absolute left-0 top-3 flex pl-3 pt-1 text-zinc-400">
              <FileText size={18} />
            </span>
            <textarea
              id="details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Details / private notes (optional)"
              rows={3}
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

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
              <option value="">Not linked to a specific member</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.full_name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="assignedTo" className="block text-sm font-medium text-zinc-700 mb-2">Assign to</label>
            <select
              id="assignedTo"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            >
              <option value="">Unassigned</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.full_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="careDate" className="block text-sm font-medium text-zinc-700 mb-2">Date</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Calendar size={18} />
              </span>
              <input
                id="careDate"
                type="date"
                value={careDate}
                onChange={(e) => setCareDate(e.target.value)}
                required
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
          <span>{isLoading ? "Savingâ€¦" : "Save Record"}</span>
        </button>
      </form>
    </div>
  );
}
