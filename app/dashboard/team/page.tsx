import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import InviteForm from "./invite-form";
import TeamMemberActions from "./team-member-actions";

interface ProfileRecord {
  id: string;
  full_name: string | null;
  role: string | null;
  phone: string | null;
}

interface Department {
  id: string;
  name: string;
}

export default async function TeamPage() {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, church_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    redirect("/dashboard");
  }

  if (profile.role === "member") {
    redirect("/dashboard");
  }

  if (profile.role === "finance") {
    redirect("/dashboard");
  }

  if (profile.role !== "admin") {
    redirect("/dashboard");
  }

  const { data: teamMembers, error: membersError } = await supabase
    .from("profiles")
    .select("id, full_name, role, phone")
    .eq("church_id", profile.church_id)
    .order("full_name", { ascending: true });

  const { data: departments, error: departmentsError } = await supabase
    .from("departments")
    .select("id, name")
    .eq("church_id", profile.church_id)
    .order("name", { ascending: true });

  if (membersError || departmentsError) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Team</div>
          <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Team Members</h1>
          <p className="mt-2 text-sm text-zinc-600">Manage church staff and invite new team members.</p>
        </div>
        <InviteForm departments={(departments ?? []) as Department[]} />
      </div>

      <div className="overflow-x-auto rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
        <table className="min-w-full divide-y divide-zinc-200">
          <thead className="bg-zinc-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Name</th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Role</th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Phone</th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 bg-white">
            {(teamMembers ?? []).map((member: ProfileRecord) => (
              <tr key={member.id} className="hover:bg-zinc-50">
                <td className="px-6 py-4 text-sm font-medium text-zinc-900">
                  {member.full_name || "Unnamed"}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${roleBadge(member.role)}`}
                  >
                    {member.role === "deactivated" ? "Deactivated" : member.role || "unknown"}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-zinc-700">{member.phone || "â€”"}</td>
                <td className="px-6 py-4">
                  <TeamMemberActions member={member} departments={(departments ?? []) as Department[]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function roleBadge(role: string | null | undefined) {
  switch (role) {
    case "admin":
      return "bg-[#252525] text-white";
    case "dept_head":
      return "bg-[#B65F4A] text-white";
    case "finance":
      return "bg-emerald-100 text-emerald-700";
    case "clerk":
      return "bg-sky-100 text-sky-700";
    case "deactivated":
      return "bg-zinc-200 text-zinc-700";
    default:
      return "bg-zinc-100 text-zinc-700";
  }
}

