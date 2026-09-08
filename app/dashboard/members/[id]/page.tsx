import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import MemberEditForm from "./member-edit-form";

interface Department {
  id: string;
  name: string;
}

interface MemberRecord {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  address: string | null;
  status: string | null;
  profile_id: string | null;
  member_type: string | null;
  photo_url: string | null;
  gender: string | null;
  marital_status: string | null;
  department_id: string | null;
  departments: { name: string } | null;
}

export default async function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createSupabaseServerClient();
  const { id } = await params;

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: member, error: memberError } = await supabase
    .from("members")
    .select(
      "id, full_name, phone, email, date_of_birth, address, status, member_type, photo_url, profile_id, gender, marital_status, department_id, departments(name)"
    )
    .eq("id", id)
    .maybeSingle<MemberRecord>();

  if (memberError || !member) {
    redirect("/dashboard/members");
  }

  const { data: departments, error: departmentsError } = await supabase
    .from("departments")
    .select("id, name")
    .order("name", { ascending: true });

  if (departmentsError) {
    redirect("/dashboard/members");
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <Link
          href="/dashboard/members"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#252525] transition hover:text-[#9c4d3c]"
        >
          <ArrowLeft size={16} />
          Back to Members
        </Link>
      </div>

      <MemberEditForm
        member={member}
        departments={(departments ?? []) as Department[]}
        hasPortalAccess={!!member.profile_id}
        memberEmail={member.email}
      />
    </div>
  );
}