"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, User, CheckCircle, AlertCircle, Loader2, Plus, X } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface TeamMember {
  id: string;
  full_name: string;
}

interface DepartmentFormProps {
  teamMembers: TeamMember[];
}

export default function DepartmentForm({ teamMembers }: DepartmentFormProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [leaderId, setLeaderId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const { error: insertError } = await supabaseBrowserClient.from("departments").insert([
        {
          name,
          leader_id: leaderId || null,
        },
      ]);

      if (insertError) {
        throw insertError;
      }

      setName("");
      setLeaderId("");
      setIsOpen(false);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to create department.");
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
        Add Department
      </button>
    );
  }

  return (
    <div className="mb-6 rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#252525]">New Department</h2>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="text-zinc-400 hover:text-zinc-600"
        >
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
          <label htmlFor="deptName" className="sr-only">Department name</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
              <Briefcase size={18} />
            </span>
            <input
              id="deptName"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              placeholder="Department name"
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="deptLeader" className="sr-only">Leader</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
              <User size={18} />
            </span>
            <select
              id="deptLeader"
              value={leaderId}
              onChange={(event) => setLeaderId(event.target.value)}
              className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            >
              <option value="">No leader assigned</option>
              {teamMembers.map((member) => (
                <option key={member.id} value={member.id}>{member.full_name}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
          <span>{isLoading ? "Creatingâ€¦" : "Create Department"}</span>
        </button>
      </form>
    </div>
  );
}
