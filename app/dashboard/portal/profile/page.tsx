import { redirect } from "next/navigation";
import { User, Phone, Mail, MapPin, Calendar, Briefcase } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface ProfileRow {
  full_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  date_of_birth: string | null;
  member_type: string | null;
  status: string | null;
  photo_url: string | null;
  departments: { name: string } | null;
}

export default async function MyProfilePage() {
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

  if (profile?.role !== "member") {
    redirect("/dashboard");
  }

  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("full_name, phone, email, address, date_of_birth, member_type, status, photo_url, departments(name)")
    .eq("profile_id", user.id)
    .maybeSingle<ProfileRow>();

  if (memberError || !member) {
    redirect("/dashboard");
  }

  function formatDate(dateStr: string | null) {
    if (!dateStr) return "Not set";
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }

  const rows = [
    { icon: Phone, label: "Phone", value: member.phone ?? "Not set" },
    { icon: Mail, label: "Email", value: member.email ?? "Not set" },
    { icon: MapPin, label: "Address", value: member.address ?? "Not set" },
    { icon: Calendar, label: "Date of Birth", value: formatDate(member.date_of_birth) },
    { icon: Briefcase, label: "Department", value: member.departments?.name ?? "Not assigned" },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">My Portal</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#252525]">My Profile</h1>
        <p className="mt-2 text-sm text-zinc-600">Your information on file with the church.</p>
      </div>

      <div className="rounded-2xl border border-zinc-100 bg-white p-8 shadow-xl shadow-zinc-200/50">
        <div className="mb-6 flex items-center gap-4">
          {member.photo_url ? (
            <img
              src={member.photo_url}
              alt={member.full_name}
              className="h-20 w-20 rounded-2xl object-cover border border-zinc-200"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
              <User size={32} />
            </div>
          )}
          <div>
            <h2 className="text-xl font-semibold text-[#252525]">{member.full_name}</h2>
            <span className="mt-1 inline-flex rounded-full bg-[#252525]/10 px-3 py-1 text-xs font-semibold capitalize text-[#252525]">
              {member.member_type ?? "member"}
            </span>
          </div>
        </div>

        <div className="divide-y divide-zinc-100 border-t border-zinc-100">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center gap-3 py-4">
              <row.icon size={18} className="shrink-0 text-zinc-400" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400">{row.label}</div>
                <div className="mt-0.5 text-sm text-zinc-900">{row.value}</div>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-6 text-xs text-zinc-400">
          To update your information, please contact the church office.
        </p>
      </div>
    </div>
  );
}
