import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Plus, Users, Briefcase, AlertTriangle, Upload } from "lucide-react";
import ExportButton from "./export-button";

function statusBadge(status: string | null | undefined) {
  switch (status) {
    case "active":
      return "bg-emerald-100 text-emerald-700";
    case "inactive":
      return "bg-zinc-100 text-zinc-700";
    default:
      return "bg-zinc-100 text-zinc-700";
  }
}

function memberTypeBadge(memberType: string | null | undefined) {
  switch (memberType) {
    case "member":
      return "bg-indigo-100 text-indigo-700";
    case "visitor":
      return "bg-amber-100 text-amber-800";
    case "new_convert":
      return "bg-sky-100 text-sky-700";
    case "transferred":
      return "bg-slate-100 text-slate-700";
    default:
      return "bg-zinc-100 text-zinc-700";
  }
}

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ flagged?: string; member_type?: string }>;
}) {
  const supabase = await createSupabaseServerClient();
  const resolvedSearchParams = await searchParams;
  const showFlaggedOnly = resolvedSearchParams.flagged === "true";
  const memberTypeFilter = resolvedSearchParams.member_type;

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "clerk") {
    redirect("/dashboard/members/new");
  }

  if (profile?.role === "finance") {
    redirect("/dashboard");
  }

  if (profile?.role === "member") {
    redirect("/dashboard");
  }

  const { data: members, error: membersError } = await supabase
    .from("members")
    .select(`id, full_name, phone, email, status, member_type, address, date_of_birth, department_id, departments(name)`)
    .order("full_name", { ascending: true });

  if (membersError) {
    redirect("/dashboard");
  }

  const { data: attendanceRecords } = await supabase
    .from("attendance_records")
    .select("member_id, service_date, present")
    .order("service_date", { ascending: false });

  const flaggedMembers = new Map<string, boolean>();

  if (attendanceRecords) {
    const groupedByMember = new Map<string, Array<{ service_date: string; present: boolean }>>();

    attendanceRecords.forEach((record: any) => {
      const memberId = record.member_id;
      const existing = groupedByMember.get(memberId) ?? [];
      existing.push({ service_date: record.service_date, present: record.present });
      groupedByMember.set(memberId, existing);
    });

    groupedByMember.forEach((records, memberId) => {
      const recentRecords = records.slice(0, 3);
      flaggedMembers.set(
        memberId,
        recentRecords.length >= 3 && recentRecords.every((record) => record.present === false)
      );
    });
  }

  let visibleMembers = members ?? [];

  if (showFlaggedOnly) {
    visibleMembers = visibleMembers.filter((member: any) => flaggedMembers.get(member.id) === true);
  }

  if (memberTypeFilter) {
    visibleMembers = visibleMembers.filter((member: any) => member.member_type === memberTypeFilter);
  }

  const count = members?.length ?? 0;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">
            {memberTypeFilter === "new_convert" ? "New Converts" : "Members"}
          </div>
          <h1 className="mt-2 text-3xl font-semibold text-[#252525]">
            {memberTypeFilter === "new_convert" ? "New Converts" : "Member management"}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {memberTypeFilter === "new_convert"
              ? "Members who recently made a first-time decision for Christ."
              : "Manage your church members, contact info, and status."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-zinc-100 bg-white px-4 py-3 shadow-sm text-sm text-zinc-600">
            <span className="block text-xs uppercase tracking-[0.16em] text-zinc-400">Total members</span>
            <span className="mt-1 block text-2xl font-semibold text-[#252525]">{count}</span>
          </div>
          <ExportButton members={members ?? []} />
          <Link
            href="/dashboard/members/import"
            className="inline-flex items-center gap-2 rounded-xl border border-[#252525] bg-white px-4 py-3 text-sm font-semibold text-[#252525] transition hover:bg-zinc-50"
          >
            <Upload size={16} />
            Import CSV
          </Link>
          <Link
            href="/dashboard/members/new"
            className="inline-flex items-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c]"
          >
            <Plus size={16} />
            Add Member
          </Link>
        </div>
      </div>

      {count === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <Users size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No members yet</h2>
          <p className="mt-2 text-sm text-zinc-600">Add your first member to start tracking attendance, contact details, and ministry groups.</p>
          <Link
            href="/dashboard/members/new"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#B65F4A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c]"
          >
            <Plus size={16} />
            Add your first member
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-4 flex justify-end">
            <Link
              href={showFlaggedOnly ? "/dashboard/members" : "/dashboard/members?flagged=true"}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                showFlaggedOnly
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <AlertTriangle size={16} />
              {showFlaggedOnly ? "Showing flagged only" : "Show flagged only"}
            </Link>
          </div>

          {visibleMembers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
              <h2 className="text-xl font-semibold text-[#252525]">
                {memberTypeFilter === "new_convert" ? "No new converts found" : "No flagged members found"}
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                {memberTypeFilter ? (
                  <>
                    <Link href="/dashboard/members" className="text-[#252525] underline">
                      Clear the filter
                    </Link>{" "}
                    to see the full member list.
                  </>
                ) : (
                  "Clear the filter to see the full member list."
                )}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
              <table className="min-w-full divide-y divide-zinc-200">
                <thead className="bg-zinc-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Name</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Phone</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Type</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Follow-up</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Department</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 bg-white">
                  {visibleMembers.map((member: any) => (
                    <tr key={member.id} className="cursor-pointer hover:bg-zinc-50">
                      <td className="px-6 py-4">
                        <Link href={`/dashboard/members/${member.id}`} className="block">
                          <div className="text-sm font-semibold text-zinc-900">{member.full_name}</div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
                            <Briefcase size={14} />
                            {member.email || "No email"}
                          </div>
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-700">{member.phone || "—"}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusBadge(member.status)}`}>
                          {member.status || "unknown"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${memberTypeBadge(member.member_type)}`}>
                          {member.member_type || "member"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {flaggedMembers.get(member.id) ? (
                          <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                            <AlertTriangle size={14} />
                            3+ absences
                          </span>
                        ) : null}
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-700">{member.departments?.name || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}