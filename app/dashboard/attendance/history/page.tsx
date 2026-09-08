import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, History, XCircle } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ExportAttendanceButton from "./export-attendance-button";

interface Department {
  id: string;
  name: string;
}

interface AttendanceRecord {
  id: string;
  service_date: string;
  present: boolean;
  members: { full_name: string | null } | null;
  departments: { name: string | null } | null;
}

export default async function AttendanceHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ department?: string; date?: string }>;
}) {
  const supabase = await createSupabaseServerClient();
  const resolvedSearchParams = await searchParams;
  const departmentFilter = resolvedSearchParams.department?.trim() ?? "";
  const dateFilter = resolvedSearchParams.date?.trim() ?? "";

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
    redirect("/dashboard/attendance");
  }

  let attendanceQuery = supabase
    .from("attendance_records")
    .select("id, service_date, present, member_id, department_id, members(full_name), departments(name)")
    .order("service_date", { ascending: false })
    .order("full_name", { foreignTable: "members", ascending: true });

  if (departmentFilter) {
    attendanceQuery = attendanceQuery.eq("department_id", departmentFilter);
  }

  if (dateFilter) {
    attendanceQuery = attendanceQuery.eq("service_date", dateFilter);
  }

  const { data: records, error: recordsError } = await attendanceQuery;

  if (recordsError) {
    redirect("/dashboard/attendance");
  }

  const attendanceRecords = (records ?? []) as unknown as AttendanceRecord[];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Attendance</div>
          <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Attendance History</h1>
          <p className="mt-2 text-sm text-zinc-600">Review attendance records by department and service date.</p>
        </div>
        <Link
          href="/dashboard/attendance"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-[#252525] shadow-sm transition hover:bg-zinc-50"
        >
          <History size={16} />
          Take Attendance
        </Link>
      </div>

      <div className="mb-6 rounded-3xl border border-zinc-100 bg-white p-5 shadow-xl shadow-zinc-200/50">
        <form method="get" className="flex flex-col gap-4 md:flex-row md:items-end">
          <div className="flex-1">
            <label htmlFor="department" className="mb-2 block text-sm font-medium text-zinc-700">Department</label>
            <select
              id="department"
              name="department"
              defaultValue={departmentFilter}
              className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            >
              <option value="">All departments</option>
              {(departments ?? []).map((department: Department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label htmlFor="date" className="mb-2 block text-sm font-medium text-zinc-700">Service Date</label>
            <input
              id="date"
              name="date"
              type="date"
              defaultValue={dateFilter}
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c]"
          >
            Apply Filters
          </button>
        </form>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-zinc-600">
          Showing {attendanceRecords.length} record{attendanceRecords.length === 1 ? "" : "s"}
        </div>
        <ExportAttendanceButton attendanceRecords={attendanceRecords} />
      </div>

      {attendanceRecords.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <h2 className="text-xl font-semibold text-[#252525]">No attendance records found</h2>
          <p className="mt-2 text-sm text-zinc-600">Start by taking attendance for a department.</p>
          <Link
            href="/dashboard/attendance"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#B65F4A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c]"
          >
            <History size={16} />
            Go to attendance
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
          <table className="min-w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Member</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Department</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {attendanceRecords.map((record) => (
                <tr key={record.id} className="hover:bg-zinc-50">
                  <td className="px-6 py-4 text-sm text-zinc-700">{record.service_date}</td>
                  <td className="px-6 py-4 text-sm font-medium text-zinc-900">{record.members?.full_name ?? "Unknown member"}</td>
                  <td className="px-6 py-4 text-sm text-zinc-700">{record.departments?.name ?? "—"}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                        record.present
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {record.present ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                      {record.present ? "Present" : "Absent"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
