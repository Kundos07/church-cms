import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ImportForm from "./import-form";

interface Department {
  id: string;
  name: string;
}

export default async function ImportMembersPage() {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: departments, error: departmentsError } = await supabase
    .from("departments")
    .select("id, name")
    .order("name", { ascending: true });

  if (departmentsError) {
    redirect("/dashboard/members");
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Members</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Import Members</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Upload a CSV file with member details and import them into your church directory.
        </p>
      </div>

      <ImportForm departments={(departments ?? []) as Department[]} />
    </div>
  );
}

