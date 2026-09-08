import { redirect } from "next/navigation";
import { HeartHandshake, User } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import CareForm from "./care-form";
import CareActions from "./care-actions";

interface CareRecord {
  id: string;
  member_id: string | null;
  record_type: string;
  title: string;
  details: string | null;
  status: string;
  assigned_to: string | null;
  care_date: string;
  members: { full_name: string } | null;
}

const TYPE_LABELS: Record<string, string> = {
  prayer_request: "Prayer Request",
  visitation: "Visitation",
  counseling: "Counseling",
  phone_call: "Phone Call",
  other: "Other",
};

function statusBadge(status: string) {
  switch (status) {
    case "new":
      return "bg-amber-100 text-amber-800";
    case "in_progress":
      return "bg-sky-100 text-sky-700";
    case "resolved":
      return "bg-emerald-100 text-emerald-700";
    default:
      return "bg-zinc-100 text-zinc-700";
  }
}

export default async function CarePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const supabase = await createSupabaseServerClient();
  const resolvedSearchParams = await searchParams;
  const statusFilter = resolvedSearchParams.status ?? "";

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

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const { data: records, error: recordsError } = await supabase
    .from("care_records")
    .select("id, member_id, record_type, title, details, status, assigned_to, care_date, members(full_name)")
    .order("care_date", { ascending: false });

  if (recordsError) {
    redirect("/dashboard");
  }

  const careList = (records ?? []) as unknown as CareRecord[];

  const visibleRecords = statusFilter ? careList.filter((r) => r.status === statusFilter) : careList;

  const { data: members } = await supabase
    .from("members")
    .select("id, full_name")
    .order("full_name", { ascending: true });

  const { data: staff } = await supabase
    .from("profiles")
    .select("id, full_name")
    .neq("role", "deactivated")
    .order("full_name", { ascending: true });

  const staffMap = new Map<string, string>();
  (staff ?? []).forEach((s: any) => staffMap.set(s.id, s.full_name ?? "Unnamed"));

  function formatDate(dateStr: string) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  const newCount = careList.filter((r) => r.status === "new").length;
  const inProgressCount = careList.filter((r) => r.status === "in_progress").length;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Pastoral Care</div>
          <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Care & Prayer Requests</h1>
          <p className="mt-2 text-sm text-zinc-600">
            {newCount > 0 ? `${newCount} new, ` : ""}{inProgressCount > 0 ? `${inProgressCount} in progress` : "Track pastoral visits, calls, and prayer requests."}
          </p>
        </div>
        <CareForm members={members ?? []} staff={staff ?? []} />
      </div>

      <div className="mb-4 flex gap-2">
        {[
          { value: "", label: "All" },
          { value: "new", label: "New" },
          { value: "in_progress", label: "In Progress" },
          { value: "resolved", label: "Resolved" },
        ].map((f) => (
          <a
            key={f.value}
            href={f.value ? `/dashboard/care?status=${f.value}` : "/dashboard/care"}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              statusFilter === f.value
                ? "bg-[#252525] text-white"
                : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            {f.label}
          </a>
        ))}
      </div>

      {visibleRecords.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <HeartHandshake size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No records yet</h2>
          <p className="mt-2 text-sm text-zinc-600">Log a prayer request, visitation, or call using the button above.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleRecords.map((record) => (
            <div key={record.id} className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#252525]/10 px-3 py-1 text-xs font-semibold text-[#252525]">
                      {TYPE_LABELS[record.record_type] ?? record.record_type}
                    </span>
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusBadge(record.status)}`}>
                      {record.status.replace("_", " ")}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-[#252525]">{record.title}</h3>
                  {record.details ? <p className="mt-1 text-sm text-zinc-600">{record.details}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-zinc-500">
                    <span>{formatDate(record.care_date)}</span>
                    {record.members?.full_name ? (
                      <span className="inline-flex items-center gap-1.5">
                        <User size={14} />
                        {record.members.full_name}
                      </span>
                    ) : null}
                    {record.assigned_to ? (
                      <span>Assigned to {staffMap.get(record.assigned_to) ?? "Unknown"}</span>
                    ) : null}
                  </div>
                </div>
                <CareActions
                  recordId={record.id}
                  currentType={record.record_type}
                  currentTitle={record.title}
                  currentDetails={record.details}
                  currentStatus={record.status}
                  currentMemberId={record.member_id}
                  currentAssignedTo={record.assigned_to}
                  currentDate={record.care_date}
                  members={members ?? []}
                  staff={staff ?? []}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
