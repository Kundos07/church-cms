import { redirect } from "next/navigation";
import { Calendar, MapPin, Clock, Briefcase } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import EventForm from "./event-form";
import EventActions from "./event-actions";

interface EventRecord {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  event_date: string;
  event_time: string | null;
  department_id: string | null;
  departments: { name: string } | null;
}

export default async function EventsPage() {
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

  const { data: events, error: eventsError } = await supabase
    .from("events")
    .select("id, title, description, location, event_date, event_time, department_id, departments(name)")
    .order("event_date", { ascending: true });

  if (eventsError) {
    redirect("/dashboard");
  }

  const eventList = (events ?? []) as unknown as EventRecord[];
  const canManage = profile?.role === "admin";

  const { data: departments } = await supabase
    .from("departments")
    .select("id, name")
    .order("name", { ascending: true });

  const today = new Date().toISOString().split("T")[0];
  const upcomingEvents = eventList.filter((e) => e.event_date >= today);
  const pastEvents = eventList.filter((e) => e.event_date < today);

  function formatDate(dateStr: string) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function formatTime(timeStr: string | null) {
    if (!timeStr) return null;
    const [hours, minutes] = timeStr.split(":");
    const date = new Date();
    date.setHours(Number(hours), Number(minutes));
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  function renderEventCard(event: EventRecord, isPast: boolean) {
    return (
      <div
        key={event.id}
        className={`rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50 ${isPast ? "opacity-60" : ""}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-[#252525]">{event.title}</h3>
            {event.description ? (
              <p className="mt-1 text-sm text-zinc-600">{event.description}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} />
                {formatDate(event.event_date)}
              </span>
              {event.event_time ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} />
                  {formatTime(event.event_time)}
                </span>
              ) : null}
              {event.location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} />
                  {event.location}
                </span>
              ) : null}
              {event.departments?.name ? (
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase size={14} />
                  {event.departments.name}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                  <Briefcase size={14} />
                  Church-wide
                </span>
              )}
            </div>
          </div>
          {canManage ? (
            <EventActions
              eventId={event.id}
              currentTitle={event.title}
              currentDescription={event.description}
              currentLocation={event.location}
              currentDate={event.event_date}
              currentTime={event.event_time}
              currentDepartmentId={event.department_id}
              departments={departments ?? []}
            />
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Events</div>
          <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Church Events</h1>
          <p className="mt-2 text-sm text-zinc-600">Upcoming programs, services, and gatherings.</p>
        </div>
        {canManage ? <EventForm departments={departments ?? []} /> : null}
      </div>

      {eventList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <Calendar size={28} />
          </div>
          <h2 className="text-xl font-semibold text-[#252525]">No events yet</h2>
          <p className="mt-2 text-sm text-zinc-600">
            {canManage ? "Create your first event using the button above." : "No events have been scheduled yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          <div>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Upcoming ({upcomingEvents.length})
            </h2>
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-zinc-500">No upcoming events.</p>
            ) : (
              <div className="space-y-4">{upcomingEvents.map((e) => renderEventCard(e, false))}</div>
            )}
          </div>

          {pastEvents.length > 0 ? (
            <div>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">
                Past ({pastEvents.length})
              </h2>
              <div className="space-y-4">{pastEvents.map((e) => renderEventCard(e, true))}</div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
