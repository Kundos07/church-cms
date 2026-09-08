"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Circle, CalendarDays, Layers3, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface Department {
  id: string;
  name: string;
}

interface MemberOption {
  id: string;
  full_name: string;
}

interface AttendanceFormProps {
  departments: Department[];
  initialServiceDate: string;
}

export default function AttendanceForm({ departments, initialServiceDate }: AttendanceFormProps) {
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [serviceDate, setServiceDate] = useState(initialServiceDate);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [hasLoadedMembers, setHasLoadedMembers] = useState(false);

  async function handleSelectSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsLoadingMembers(true);
    setHasLoadedMembers(false);

    try {
      const { data, error: membersError } = await supabaseBrowserClient
        .from("members")
        .select("id, full_name")
        .eq("department_id", selectedDepartmentId)
        .order("full_name");

      if (membersError) {
        throw membersError;
      }

      const nextMembers = (data ?? []) as MemberOption[];
      setMembers(nextMembers);
      setAttendance(Object.fromEntries(nextMembers.map((member) => [member.id, true])));
      setHasLoadedMembers(true);
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to load members.");
    } finally {
      setIsLoadingMembers(false);
    }
  }

  async function handleSaveAttendance() {
    if (!members.length) {
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setIsSaving(true);

    try {
      const rows = members.map((member) => ({
        department_id: selectedDepartmentId,
        member_id: member.id,
        service_date: serviceDate,
        present: attendance[member.id] ?? true,
      }));

      const { error: insertError } = await supabaseBrowserClient
        .from("attendance_records")
        .upsert(rows, { onConflict: "department_id,member_id,service_date" });

      if (insertError) {
        throw insertError;
      }

      setSuccessMessage("Attendance saved successfully.");
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to save attendance.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleReset() {
    setSelectedDepartmentId("");
    setServiceDate(initialServiceDate);
    setMembers([]);
    setAttendance({});
    setHasLoadedMembers(false);
    setError(null);
    setSuccessMessage(null);
  }

  const presentCount = useMemo(() => members.filter((member) => attendance[member.id] !== false).length, [attendance, members]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-100 bg-white p-8 shadow-xl shadow-zinc-200/50">
        <form className="space-y-5" onSubmit={handleSelectSubmit}>
          {error ? (
            <div className="rounded-md border border-red-100 bg-red-50 p-3 text-sm text-red-700 flex items-center gap-2">
              <CheckCircle size={18} className="text-red-700" />
              <span>{error}</span>
            </div>
          ) : null}

          {successMessage ? (
            <div className="rounded-md border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700 flex items-center gap-2">
              <CheckCircle size={18} className="text-emerald-700" />
              <span>{successMessage}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="department" className="mb-2 block text-sm font-medium text-zinc-700">Department</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Layers3 size={18} />
              </span>
              <select
                id="department"
                value={selectedDepartmentId}
                onChange={(event) => setSelectedDepartmentId(event.target.value)}
                className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
                required
              >
                <option value="">Select a department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>{department.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="serviceDate" className="mb-2 block text-sm font-medium text-zinc-700">Service Date</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <CalendarDays size={18} />
              </span>
              <input
                id="serviceDate"
                type="date"
                value={serviceDate}
                onChange={(event) => setServiceDate(event.target.value)}
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoadingMembers || !selectedDepartmentId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
          >
            {isLoadingMembers ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
            <span>{isLoadingMembers ? "Loading membersâ€¦" : "Continue to attendance"}</span>
          </button>
        </form>
      </div>

      {hasLoadedMembers ? (
        <div className="rounded-2xl border border-zinc-100 bg-white p-8 shadow-xl shadow-zinc-200/50">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-[#252525]">Attendance Checklist</h2>
              <p className="mt-1 text-sm text-zinc-600">
                {presentCount} of {members.length} marked present
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="text-sm font-semibold text-[#B65F4A] transition hover:text-[#9c4d3c]"
            >
              Take another department
            </button>
          </div>

          <div className="space-y-3">
            {members.map((member) => {
              const isPresent = attendance[member.id] !== false;
              return (
                <div key={member.id} className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3">
                  <span className="text-sm font-medium text-zinc-800">{member.full_name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttendance((current) => ({
                        ...current,
                        [member.id]: !isPresent,
                      }))
                    }
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                      isPresent
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-zinc-200 text-zinc-700"
                    }`}
                  >
                    {isPresent ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    {isPresent ? "Present" : "Absent"}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleSaveAttendance}
              disabled={isSaving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B65F4A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
            >
              {isSaving ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
              <span>{isSaving ? "Saving attendanceâ€¦" : "Save Attendance"}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

