"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HeartHandshake, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

export default function PrayerRequestForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(false);
    setIsLoading(true);

    try {
      const {
        data: { user },
      } = await supabaseBrowserClient.auth.getUser();

      const { data: memberData, error: memberLookupError } = await supabaseBrowserClient
        .from("members")
        .select("id")
        .eq("profile_id", user?.id)
        .single();

      if (memberLookupError || !memberData) {
        throw new Error("Could not find your member record.");
      }

      const { error: insertError } = await supabaseBrowserClient.from("care_records").insert([
        {
          record_type: "prayer_request",
          title,
          details: details || null,
          member_id: memberData.id,
          status: "new",
          care_date: new Date().toISOString().split("T")[0],
          recorded_by: user?.id ?? null,
        },
      ]);

      if (insertError) {
        throw insertError;
      }

      setTitle("");
      setDetails("");
      setSuccess(true);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to submit prayer request.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50">
      <h2 className="mb-4 text-lg font-semibold text-[#252525]">Submit a Prayer Request</h2>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {error ? (
          <div className="rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        {success ? (
          <div className="rounded-md bg-emerald-50 border border-emerald-100 p-3 text-emerald-700 flex items-center gap-2">
            <CheckCircle size={18} />
            <span>Your prayer request has been submitted.</span>
          </div>
        ) : null}

        <div>
          <label htmlFor="title" className="sr-only">Title</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
              <HeartHandshake size={18} />
            </span>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="What would you like prayer for?"
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="details" className="sr-only">Details</label>
          <textarea
            id="details"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Additional details (optional)"
            rows={3}
            className="w-full rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
          <span>{isLoading ? "Submittingâ€¦" : "Submit Prayer Request"}</span>
        </button>
      </form>
    </div>
  );
}
