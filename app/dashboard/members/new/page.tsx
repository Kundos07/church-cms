import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Inter } from "next/font/google";
import MemberForm from "./member-form";

const inter = Inter({ subsets: ["latin"] });

export default async function NewMemberPage() {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: departments, error: departmentError } = await supabase
    .from("departments")
    .select("id, name")
    .order("name", { ascending: true });

  if (departmentError) {
    redirect("/dashboard/members");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "finance") {
    redirect("/dashboard");
  }

  return (
    <div className="max-w-3xl mx-auto">
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-xl shadow-zinc-200/50 border border-zinc-100">
          <h1 className="text-3xl font-semibold text-[#252525]">Add Member</h1>
          <p className="mt-2 text-sm text-zinc-600">Create a new member and assign them to a ministry department.</p>
        </div>
        <MemberForm departments={departments ?? []} />
      </div>
    );
}
