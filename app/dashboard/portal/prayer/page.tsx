import { redirect } from "next/navigation";
import { HeartHandshake } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import PrayerRequestForm from "./prayer-request-form";

interface PrayerRow {
  id: string;
  title: string;
  details: string | null;
  status: string;
  care_date: string;
}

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

export default async function MyPrayerRequestsPage() {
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
    .from("care_records")
    .select("id, title, details, status, care_date")
    .eq("record_type", "prayer_request")
    .order("care_date", { ascending: false });

  if (recordsError) {
    redirect("/dashboard");
  }

  const prayerList = (records ?? []) as PrayerRow[];

  function formatDate(dateStr: string) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">My Portal</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Prayer Requests</h1>
        <p className="mt-2 text-sm text-zinc-600">Submit a prayer request and track its status.</p>
      </div>

      <PrayerRequestForm />

      {prayerList.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <HeartHandshake size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No prayer requests yet</h2>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {prayerList.map((record) => (
            <div key={record.id} className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-[#252525]">{record.title}</h3>
                  {record.details ? <p className="mt-1 text-sm text-zinc-600">{record.details}</p> : null}
                  <div className="mt-2 text-xs text-zinc-500">{formatDate(record.care_date)}</div>
                </div>
                <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusBadge(record.status)}`}>
                  {record.status.replace("_", " ")}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
