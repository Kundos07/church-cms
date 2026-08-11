import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import TrendsChart from "./trends-chart";

interface AttendanceRow {
  service_date: string;
  present: boolean;
  department_id: string | null;
  departments: { name: string } | null;
}

export default async function AttendanceTrendsPage() {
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

  if (profile?.role === "member") {
    redirect("/dashboard");
  }

  if (profile?.role === "finance") {
    redirect("/dashboard");
  }

  if (profile?.role === "clerk") {
    redirect("/dashboard/members/new");
  }

  const { data: records, error: recordsError } = await supabase
    .from("attendance_records")
    .select("service_date, present, department_id, departments(name)")
    .order("service_date", { ascending: true });

  if (recordsError) {
    redirect("/dashboard/attendance");
  }

  const rows = (records ?? []) as unknown as AttendanceRow[];

  // Overall attendance per service date
  const overallMap = new Map<string, { present: number; total: number }>();
  rows.forEach((row) => {
    const entry = overallMap.get(row.service_date) ?? { present: 0, total: 0 };
    entry.total += 1;
    if (row.present) entry.present += 1;
    overallMap.set(row.service_date, entry);
  });

  const overallData = Array.from(overallMap.entries())
    .map(([date, { present, total }]) => ({ date, present, total }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12); // last 12 service dates

  // Per-department present counts per service date
  const deptDateMap = new Map<string, Map<string, number>>(); // date -> deptName -> presentCount
  const deptNames = new Set<string>();

  rows.forEach((row) => {
    if (!row.present) return;
    const deptName = row.departments?.name ?? "No department";
    deptNames.add(deptName);
    const dateMap = deptDateMap.get(row.service_date) ?? new Map<string, number>();
    dateMap.set(deptName, (dateMap.get(deptName) ?? 0) + 1);
    deptDateMap.set(row.service_date, dateMap);
  });

  const recentDates = overallData.map((d) => d.date);
  const departmentData = recentDates.map((date) => {
    const dateMap = deptDateMap.get(date) ?? new Map<string, number>();
    const entry: Record<string, string | number> = { date };
    deptNames.forEach((name) => {
      entry[name] = dateMap.get(name) ?? 0;
    });
    return entry;
  });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Attendance</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#1F3A5F]">Attendance Trends</h1>
        <p className="mt-2 text-sm text-zinc-600">Attendance patterns across recent services.</p>
      </div>

      <TrendsChart
        overallData={overallData}
        departmentData={departmentData}
        departmentNames={Array.from(deptNames)}
      />
    </div>
  );
}