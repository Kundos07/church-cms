import { redirect } from "next/navigation";
import { Mail, Clock, Users } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface LogRecord {
  id: string;
  message: string;
  recipient_count: number;
  sent_at: string;
  sent_by: string;
}

export default async function BroadcastHistoryPage() {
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

  if (!profile || profile.role === "member") {
    redirect("/dashboard");
  }

  if (profile.role === "finance") {
    redirect("/dashboard");
  }

  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  const { data: logs, error: logsError } = await supabase
    .from("communication_log")
    .select("id, message, recipient_count, sent_at, sent_by")
    .order("sent_at", { ascending: false });

  if (logsError) {
    redirect("/dashboard/communication");
  }

  const logList = (logs ?? []) as LogRecord[];

  const senderIds = [...new Set(logList.map((l) => l.sent_by).filter(Boolean))];
  const senderMap = new Map<string, string>();

  if (senderIds.length > 0) {
    const { data: senders } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", senderIds);

    (senders ?? []).forEach((sender: any) => {
      senderMap.set(sender.id, sender.full_name ?? "Unknown");
    });
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Communication</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Broadcast History</h1>
        <p className="mt-2 text-sm text-zinc-600">Past WhatsApp broadcasts sent from this church.</p>
      </div>

      {logList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <Mail size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No broadcasts sent yet</h2>
          <p className="mt-2 text-sm text-zinc-600">Sent messages will appear here once you send your first broadcast.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {logList.map((log) => (
            <div
              key={log.id}
              className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50"
            >
              <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} />
                  {formatDate(log.sent_at)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users size={14} />
                  {log.recipient_count} recipient{log.recipient_count === 1 ? "" : "s"}
                </span>
                <span className="text-zinc-400">
                  Sent by {senderMap.get(log.sent_by) ?? "Unknown"}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-zinc-800">{log.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
