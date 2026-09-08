import { redirect } from "next/navigation";
import { Briefcase, Users } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import DepartmentForm from "./department-form";
import DepartmentActions from "./department-actions";

interface DepartmentRecord {
  id: string;
  name: string;
  leader_id: string | null;
}

export default async function DepartmentsPage() {
  const supabase = await createSupabaseServerClient();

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

  const isAdmin = profile?.role === "admin";

  const { data: departments, error: departmentsError } = await supabase
    .from("departments")
    .select("id, name, leader_id")
    .order("name", { ascending: true });

  if (departmentsError) {
    redirect("/dashboard");
  }

  const departmentList = (departments ?? []) as DepartmentRecord[];

  const { data: teamProfiles } = await supabase
    .from("profiles")
    .select("id, full_name")
    .neq("role", "deactivated")
    .order("full_name", { ascending: true });

  const teamMembers = (teamProfiles ?? []) as { id: string; full_name: string }[];

  const leaderMap = new Map<string, string>();
  teamMembers.forEach((member) => leaderMap.set(member.id, member.full_name ?? "Unnamed"));

  const { data: members } = await supabase.from("members").select("department_id");

  const memberCounts = new Map<string, number>();
  (members ?? []).forEach((member: any) => {
    if (member.department_id) {
      memberCounts.set(member.department_id, (memberCounts.get(member.department_id) ?? 0) + 1);
    }
  });

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">People</div>
          <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Groups & Departments</h1>
          <p className="mt-2 text-sm text-zinc-600">Ministry groups and departments in your church.</p>
        </div>
        {isAdmin ? <DepartmentForm teamMembers={teamMembers} /> : null}
      </div>

      {departmentList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <Briefcase size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No departments yet</h2>
          <p className="mt-2 text-sm text-zinc-600">
            {isAdmin ? "Create your first department using the button above." : "No departments have been created yet."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
          <table className="min-w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Department</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Leader</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Members</th>
                {isAdmin ? (
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Actions</th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {departmentList.map((department) => (
                <tr key={department.id} className="hover:bg-zinc-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Briefcase size={16} className="text-[#252525]" />
                      <span className="text-sm font-semibold text-zinc-900">{department.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-700">
                    {department.leader_id ? leaderMap.get(department.leader_id) ?? "Unknown" : (
                      <span className="text-zinc-400">Not assigned</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#252525]/10 px-3 py-1 text-xs font-semibold text-[#252525]">
                      <Users size={12} />
                      {memberCounts.get(department.id) ?? 0}
                    </span>
                  </td>
                  {isAdmin ? (
                    <td className="px-6 py-4">
                      <DepartmentActions
                        departmentId={department.id}
                        currentName={department.name}
                        currentLeaderId={department.leader_id}
                        teamMembers={teamMembers}
                      />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
