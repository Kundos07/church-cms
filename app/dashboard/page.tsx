import { Users, Calendar, Layers, AlertTriangle, DollarSign, HeartHandshake, TrendingUp, MessageSquare, UserPlus, CalendarPlus } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import Link from "next/link";
import DashboardSparkline from "./dashboard-sparkline";
import DemographicsCharts from "./demographics-charts";

type AttendanceRecord = { member_id: string; service_date: string; present: boolean };
type MonthlyGivingEntry = { amount: string | number };
type UpcomingEvent = { id: string; title: string; event_date: string; event_time?: string };

const CURRENT_TIME = Date.now();

export default async function Page() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, church_id")
    .eq("id", user.id)
    .single();

  const role = typeof profile?.role === "string" ? profile.role : "clerk";

  if (role === "member") {
    const { data: memberProfile } = await supabase
      .from("profiles")
      .select("full_name, churches(name)")
      .eq("id", user.id)
      .single();

    const memberName = memberProfile?.full_name ?? "Member";
    const churchName = (memberProfile?.churches as unknown as { name: string } | null)?.name ?? "Church";

    const { data: memberRow } = await supabase
      .from("members")
      .select("id")
      .eq("profile_id", user.id)
      .maybeSingle();

    let myCelebration = null;
    if (memberRow && profile?.church_id) {
      const { data: myCelebrations } = await supabase.rpc("get_upcoming_celebrations", {
        church_id_param: profile.church_id,
        days_ahead: 7,
      });
      myCelebration = (myCelebrations ?? []).find((c: any) => c.member_id === memberRow.id) ?? null;
    }

    return (
      <section className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-zinc-100 bg-white p-8 shadow">
          <h2 className="text-xl font-semibold text-ink">Welcome to {churchName}</h2>
          <p className="mt-1 text-sm text-zinc-600">{memberName}</p>
          <div className="mt-6 rounded-2xl border border-dashed border-zinc-200 bg-white/50 p-6 text-center">
            <h3 className="text-lg font-semibold text-ink">Member portal coming soon</h3>
            <p className="mt-2 text-sm text-zinc-600">This area will contain your member tools and profile.</p>
          </div>
          {myCelebration ? (
            <div className="mt-4 rounded-2xl border border-[#B65F4A]/30 bg-[#B65F4A]/5 p-4 text-center">
              <p className="text-sm font-semibold text-brand">
                🎉 Your {myCelebration.occasion} is coming up on{" "}
                {new Date(myCelebration.celebration_date + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric" })}!
              </p>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  if (role === "clerk") {
    return (
      <section className="rounded-2xl border border-zinc-100 bg-white p-8 shadow">
        <h2 className="text-xl font-semibold text-ink">
          Ready to take attendance or add a new member?
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          Choose a quick action to get started.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/dashboard/attendance"
            className="rounded-xl bg-[#252525] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#9c4d3c]"
          >
            Take Attendance
          </Link>
          <Link
            href="/dashboard/members/new"
            className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-ink transition hover:bg-zinc-50"
          >
            Add New Member
          </Link>
        </div>
      </section>
    );
  }

  if (role === "finance") {
    return (
      <section className="mx-auto max-w-3xl rounded-2xl border border-zinc-100 bg-white p-8 shadow">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Finance</div>
          <h2 className="mt-2 text-3xl font-semibold text-ink">Welcome back</h2>
          <p className="mt-2 text-sm text-zinc-600">Access your finance dashboard and manage church giving and expenses.</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/dashboard/finance"
            className="rounded-xl bg-[#252525] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#9c4d3c]"
          >
            Go to Finance
          </Link>
        </div>
      </section>
    );
  }

  // Admin / dept_head dashboard
  const { count } = await supabase
    .from("members")
    .select("*", { count: "exact", head: true });

  const { count: departmentCount } = await supabase
    .from("departments")
    .select("*", { count: "exact", head: true });

  const { data: attendanceRecords } = await supabase
    .from("attendance_records")
    .select("member_id, service_date, present")
    .order("service_date", { ascending: false });

  const memberCount = count ?? 0;
  const flaggedMembers = new Map<string, boolean>();

  if (attendanceRecords) {
    const groupedByMember = new Map<string, Array<{ service_date: string; present: boolean }>>();

    attendanceRecords.forEach((record: { member_id: string; service_date: string; present: boolean }) => {
      const memberId = record.member_id;
      const existing = groupedByMember.get(memberId) ?? [];
      existing.push({ service_date: record.service_date, present: record.present });
      groupedByMember.set(memberId, existing);
    });

    groupedByMember.forEach((records, memberId) => {
      const recentRecords = records.slice(0, 3);
      flaggedMembers.set(
        memberId,
        recentRecords.length >= 3 && recentRecords.every((record) => record.present === false)
      );
    });
  }

  const needsFollowUpCount = Array.from(flaggedMembers.values()).filter(Boolean).length;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split("T")[0];

  const thisWeekAttendance = (attendanceRecords ?? []).filter(
    (record: AttendanceRecord) => record.service_date >= sevenDaysAgoStr && record.present === true
  ).length;

  // Upcoming events (next 3)
  const today = new Date().toISOString().split("T")[0];
  const { data: upcomingEvents } = await supabase
    .from("events")
    .select("id, title, event_date, event_time")
    .gte("event_date", today)
    .order("event_date", { ascending: true })
    .limit(3);

  const { data: upcomingCelebrations } = profile?.church_id
    ? await supabase.rpc("get_upcoming_celebrations", {
        church_id_param: profile.church_id,
        days_ahead: 7,
      })
    : { data: [] };

  // This month's giving (income only)
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];

  const { data: monthlyGiving } = await supabase
    .from("financial_transactions")
    .select("amount")
    .eq("transaction_type", "income")
    .gte("transaction_date", monthStart);

  const monthlyGivingTotal = (monthlyGiving ?? []).reduce((sum, t: MonthlyGivingEntry) => sum + Number(t.amount), 0);

  // Open pastoral care count
  const { count: openCareCount } = await supabase
    .from("care_records")
    .select("*", { count: "exact", head: true })
    .in("status", ["new", "in_progress"]);

  const { data: demographicsData } = await supabase
    .from("members")
    .select("gender, marital_status, date_of_birth");

  const genderCounts = { male: 0, female: 0, not_specified: 0 };
  const maritalCounts = { single: 0, married: 0, divorced: 0, widowed: 0, not_specified: 0 };
  const ageCounts = { "Under 18": 0, "18-30": 0, "31-50": 0, "51+": 0, "Unknown": 0 };

  (demographicsData ?? []).forEach((m: { gender?: string | null; marital_status?: string | null; date_of_birth?: string | null }) => {
    if (m.gender === "male") genderCounts.male++;
    else if (m.gender === "female") genderCounts.female++;
    else genderCounts.not_specified++;

    if (m.marital_status && Object.prototype.hasOwnProperty.call(maritalCounts, m.marital_status)) {
      maritalCounts[m.marital_status as keyof typeof maritalCounts]++;
    } else {
      maritalCounts.not_specified++;
    }

    if (!m.date_of_birth) {
      ageCounts["Unknown"]++;
    } else {
      const age = Math.floor((CURRENT_TIME - new Date(m.date_of_birth).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
      if (age < 18) ageCounts["Under 18"]++;
      else if (age <= 30) ageCounts["18-30"]++;
      else if (age <= 50) ageCounts["31-50"]++;
      else ageCounts["51+"]++;
    }
  });

  const genderChartData = [
    { name: "Male", value: genderCounts.male },
    { name: "Female", value: genderCounts.female },
    { name: "Not specified", value: genderCounts.not_specified },
  ].filter((d) => d.value > 0);

  const maritalChartData = [
    { name: "Single", value: maritalCounts.single },
    { name: "Married", value: maritalCounts.married },
    { name: "Divorced", value: maritalCounts.divorced },
    { name: "Widowed", value: maritalCounts.widowed },
    { name: "Not specified", value: maritalCounts.not_specified },
  ].filter((d) => d.value > 0);

  const ageChartData = Object.entries(ageCounts)
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0);

  // Attendance sparkline data — last 8 service dates, overall present count
  const overallByDate = new Map<string, { present: number; total: number }>();
  (attendanceRecords ?? []).forEach((record: AttendanceRecord) => {
    const entry = overallByDate.get(record.service_date) ?? { present: 0, total: 0 };
    entry.total += 1;
    if (record.present) entry.present += 1;
    overallByDate.set(record.service_date, entry);
  });

  const sparklineData = Array.from(overallByDate.entries())
    .map(([date, { present }]) => ({ date, present }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-8);

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(amount);
  }

  function formatEventDate(dateStr: string) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-teal" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 text-xs text-zinc-500 sm:text-sm">Total Members</div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-deep sm:h-10 sm:w-10">
              <Users />
            </div>
          </div>
          <div className="mt-4 text-2xl font-semibold text-[#252525] sm:text-3xl">{memberCount.toLocaleString()}</div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-sage" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 text-xs text-zinc-500 sm:text-sm">This Week&apos;s Attendance</div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage-soft text-sage-deep sm:h-10 sm:w-10">
              <Calendar />
            </div>
          </div>
          <div className="mt-4 text-2xl font-semibold text-[#252525] sm:text-3xl">{thisWeekAttendance.toLocaleString()}</div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-plum" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 text-xs text-zinc-500 sm:text-sm">Active Departments</div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-plum-soft text-plum-deep sm:h-10 sm:w-10">
              <Layers />
            </div>
          </div>
          <div className="mt-4 text-2xl font-semibold text-[#252525] sm:text-3xl">{(departmentCount ?? 0).toLocaleString()}</div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-brand-soft bg-brand-soft p-4 shadow sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-brand" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs text-brand-dark sm:text-sm">Attendance Follow-up</div>
              <div className="text-xs text-brand-dark/80">3+ consecutive absences</div>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark sm:h-10 sm:w-10">
              <AlertTriangle />
            </div>
          </div>
          <Link
            href="/dashboard/members?flagged=true"
            className="mt-4 block text-2xl font-semibold text-brand-dark hover:underline sm:text-3xl"
          >
            {needsFollowUpCount.toLocaleString()}
          </Link>
        </div>
      </section>

      

      <section className="rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.12em] text-zinc-500">Quick Actions</h3>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/dashboard/communication/sms"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark sm:w-auto"
          >
            <MessageSquare size={16} />
            Send SMS
          </Link>
          <Link
            href="/dashboard/members/new"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-ink transition hover:bg-zinc-50 sm:w-auto"
          >
            <UserPlus size={16} className="text-teal" />
            Add Member
          </Link>
          <Link
            href="/dashboard/events"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-ink transition hover:bg-zinc-50 sm:w-auto"
          >
            <CalendarPlus size={16} className="text-amber" />
            Add Event
          </Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-amber" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 text-xs text-zinc-500 sm:text-sm">This Month&apos;s Giving</div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber-deep sm:h-10 sm:w-10">
              <DollarSign />
            </div>
          </div>
          <Link href="/dashboard/finance" className="mt-4 block text-2xl font-semibold text-[#252525] hover:underline sm:text-3xl">
            {formatCurrency(monthlyGivingTotal)}
          </Link>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-brand" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 text-xs text-zinc-500 sm:text-sm">Open Pastoral Care</div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark sm:h-10 sm:w-10">
              <HeartHandshake />
            </div>
          </div>
          <Link href="/dashboard/care" className="mt-4 block text-2xl font-semibold text-[#252525] hover:underline sm:text-3xl">
            {(openCareCount ?? 0).toLocaleString()}
          </Link>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-teal" />
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="min-w-0 text-xs text-zinc-500 sm:text-sm">Attendance Trend</div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-deep sm:h-10 sm:w-10">
              <TrendingUp />
            </div>
          </div>
          <DashboardSparkline data={sparklineData} />
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-zinc-500">
            <span aria-hidden="true" className="h-4 w-1 rounded-full bg-amber" />
            Upcoming Events
          </h3>
          <Link href="/dashboard/events" className="text-xs font-semibold text-ink hover:underline">
            View all
          </Link>
        </div>
        {(!upcomingEvents || upcomingEvents.length === 0) ? (
          <p className="text-sm text-zinc-500">No upcoming events scheduled.</p>
        ) : (
          <div className="space-y-3">
            {upcomingEvents.map((event: UpcomingEvent) => (
              <div key={event.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 px-4 py-3">
                <span className="min-w-0 text-sm font-medium text-zinc-900">{event.title}</span>
                <span className="shrink-0 rounded-full bg-amber-soft px-2 py-1 text-xs font-semibold text-amber-deep">{formatEventDate(event.event_date)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
      
      <section className="rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-zinc-500">
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-brand" />
          Birthdays & Anniversaries (Next 7 Days)
        </h3>
        {(!upcomingCelebrations || upcomingCelebrations.length === 0) ? (
          <p className="text-sm text-zinc-500">No birthdays or anniversaries in the next 7 days.</p>
        ) : (
          <div className="space-y-3">
            {upcomingCelebrations.map((c: any) => (
              <div key={`${c.member_id}-${c.occasion}`} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 px-4 py-3">
                <span className="min-w-0 text-sm font-medium text-zinc-900">
                  {c.full_name}
                  <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold capitalize text-brand-dark">
                    {c.occasion}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-zinc-500">
                  {new Date(c.celebration_date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-zinc-100 bg-white p-4 shadow sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-zinc-500">
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-plum" />
          Member Demographics
        </h3>
        <DemographicsCharts
          genderData={genderChartData}
          maritalData={maritalChartData}
          ageData={ageChartData}
        />
      </section>
    </div>
  );
}