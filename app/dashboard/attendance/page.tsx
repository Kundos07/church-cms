import Link from "next/link";
import { redirect } from "next/navigation";
import { History } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import AttendanceForm from "./attendance-form";

interface Department {
  id: string;
  name: string;
}

export default async function AttendancePage() {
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

  if (profile?.role === "finance") {
    redirect("/dashboard");
  }

  const { data: departments, error: departmentsError } = await supabase
    .from("departments")
    .select("id, name")
    .order("name", { ascending: true });

  if (departmentsError) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Attendance</div>
          <h1 className="mt-2 text-3xl font-semibold text-[#1F3A5F]">Take Attendance</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Select a department and service date to record attendance for your members.
          </p>
        </div>
        <Link
          href="/dashboard/attendance/history"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-[#1F3A5F] shadow-sm transition hover:bg-zinc-50"
        >
          <History size={16} />
          View Attendance History
        </Link>
      </div>

      <AttendanceForm
        departments={(departments ?? []) as Department[]}
        initialServiceDate={new Date().toISOString().split("T")[0]}
      />
    </div>
  );
}
