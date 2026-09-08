import { redirect } from "next/navigation";
import { Calendar, CheckCircle2, XCircle } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface AttendanceRow {
  id: string;
  service_date: string;
  present: boolean;
  departments: { name: string } | null;
}

export default async function MyAttendancePage() {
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

  const { data: records, error: recordsError } = await supabase
    .from("attendance_records")
    .select("id, service_date, present, departments(name)")
    .order("service_date", { ascending: false });

  if (recordsError) {
    redirect("/dashboard");
  }

  const attendanceList = (records ?? []) as unknown as AttendanceRow[];

  function formatDate(dateStr: string) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  const presentCount = attendanceList.filter((r) => r.present).length;
  const totalCount = attendanceList.length;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">My Portal</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#252525]">My Attendance</h1>
        <p className="mt-2 text-sm text-zinc-600">
          {totalCount > 0 ? `Present at ${presentCount} of ${totalCount} tracked services.` : "Your attendance history."}
        </p>
      </div>

      {attendanceList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <Calendar size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No attendance recorded yet</h2>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-zinc-200/50">
          <table className="min-w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Department</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {attendanceList.map((record) => (
                <tr key={record.id}>
                  <td className="px-6 py-4 text-sm text-zinc-700">{formatDate(record.service_date)}</td>
                  <td className="px-6 py-4 text-sm text-zinc-700">{record.departments?.name ?? "â€”"}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                        record.present ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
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

