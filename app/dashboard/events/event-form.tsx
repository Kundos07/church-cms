"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, MapPin, Briefcase, FileText, CheckCircle, AlertCircle, Loader2, Plus, X } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface Department {
  id: string;
  name: string;
}

interface EventFormProps {
  departments: Department[];
}

export default function EventForm({ departments }: EventFormProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const {
        data: { user },
      } = await supabaseBrowserClient.auth.getUser();

      const { error: insertError } = await supabaseBrowserClient.from("events").insert([
        {
          title,
          description: description || null,
          location: location || null,
          event_date: eventDate,
          event_time: eventTime || null,
          department_id: departmentId || null,
          created_by: user?.id ?? null,
        },
      ]);

      if (insertError) {
        throw insertError;
      }

      setTitle("");
      setDescription("");
      setLocation("");
      setEventDate("");
      setEventTime("");
      setDepartmentId("");
      setIsOpen(false);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to create event.");
    } finally {
      setIsLoading(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c]"
      >
        <Plus size={16} />
        New Event
      </button>
    );
  }

  return (
    <div className="mb-6 rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50 w-full">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#252525]">New Event</h2>
        <button type="button" onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-zinc-600">
          <X size={18} />
        </button>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {error ? (
          <div className="rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <div>
          <label htmlFor="title" className="sr-only">Event title</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
              <Calendar size={18} />
            </span>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Event title"
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="description" className="sr-only">Description</label>
          <div className="relative">
            <span className="absolute left-0 top-3 flex pl-3 pt-1 text-zinc-400">
              <FileText size={18} />
            </span>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
              rows={3}
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="eventDate" className="block text-sm font-medium text-zinc-700 mb-2">Date</label>
            <input
              id="eventDate"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
          <div>
            <label htmlFor="eventTime" className="block text-sm font-medium text-zinc-700 mb-2">Time (optional)</label>
            <input
              id="eventTime"
              type="time"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="location" className="sr-only">Location</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
              <MapPin size={18} />
            </span>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional)"
              className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="department" className="sr-only">Department</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
              <Briefcase size={18} />
            </span>
            <select
              id="department"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            >
              <option value="">Church-wide (no specific department)</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
          <span>{isLoading ? "Creatingâ€¦" : "Create Event"}</span>
        </button>
      </form>
    </div>
  );
}
