"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  CalendarCheck,
  Users,
  User,
  UserPlus,
  Sparkles,
  Briefcase,
  Mail,
  History,
  Mailbox,
  MessageSquare,
  ChevronDown,
  TrendingUp,
  Wallet,
  DollarSign,
  HeartHandshake,
  Settings,
  Zap,
} from "lucide-react";

type NavLink = {
  label: string;
  href: string;
  icon: any;
  roles: string[];
  comingSoon?: boolean;
  exact?: boolean;
};

type NavGroup = {
  label: string;
  icon: any;
  roles: string[];
  links: NavLink[];
};

const standaloneItems: NavLink[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["admin", "dept_head", "clerk"] },
];

const attendanceGroup: NavGroup = {
  label: "Attendance",
  icon: CalendarCheck,
  roles: ["admin", "dept_head", "clerk"],
  links: [
    { label: "Take Attendance", href: "/dashboard/attendance", icon: CalendarCheck, roles: ["admin", "dept_head", "clerk"] },
    { label: "History", href: "/dashboard/attendance/history", icon: History, roles: ["admin", "dept_head", "clerk"] },
    { label: "Trends", href: "/dashboard/attendance/trends", icon: TrendingUp, roles: ["admin", "dept_head", "clerk"] },
  ],
};

const peopleGroup: NavGroup = {
  label: "People",
  icon: Users,
  roles: ["admin", "dept_head"],
  links: [
    { label: "All Members", href: "/dashboard/members", icon: Users, roles: ["admin", "dept_head"] },
    { label: "New Converts", href: "/dashboard/members?member_type=new_convert", icon: Sparkles, roles: ["admin", "dept_head"] },
    { label: "Add Member", href: "/dashboard/members/new", icon: UserPlus, roles: ["admin", "dept_head"] },
    { label: "Groups & Departments", href: "/dashboard/departments", icon: Briefcase, roles: ["admin", "dept_head"] },
  ],
};

const communicationGroup: NavGroup = {
  label: "Communication",
  icon: Mail,
  roles: ["admin"],
  links: [
    { label: "WhatsApp Broadcast", href: "/dashboard/communication", icon: Mail, roles: ["admin"], exact: true },
    { label: "Email", href: "/dashboard/communication/email", icon: Mailbox, roles: ["admin"] },
    { label: "SMS", href: "/dashboard/communication/sms", icon: MessageSquare, roles: ["admin"] },
    { label: "Broadcast History", href: "/dashboard/communication/history", icon: History, roles: ["admin"] },
    { label: "Messaging Units", href: "/dashboard/communication/units", icon: Zap, roles: ["admin"] },
  ],
};

const groups: NavGroup[] = [attendanceGroup, peopleGroup, communicationGroup];

const teamItem: NavLink = { label: "Team", href: "/dashboard/team", icon: Users, roles: ["admin"] };
const financeItem: NavLink = { label: "Finance", href: "/dashboard/finance", icon: Wallet, roles: ["admin", "finance"] };
const settingsItem: NavLink = { label: "Settings", href: "/dashboard/settings", icon: Settings, roles: ["admin"], exact: true };
const settingsGroup: NavGroup = {
  label: "Settings",
  icon: Settings,
  roles: ["admin"],
  links: [settingsItem, teamItem],
};
const careItem: NavLink = { label: "Pastoral Care", href: "/dashboard/care", icon: HeartHandshake, roles: ["admin"] };
const eventsItem: NavLink = {
  label: "Events",
  href: "/dashboard/events",
  icon: Calendar,
  roles: ["admin", "dept_head", "clerk"],
};
const clerkAddMember: NavLink = { label: "Add Member", href: "/dashboard/members/new", icon: UserPlus, roles: ["clerk"] };

const memberPortalItems: NavLink[] = [
  { label: "My Profile", href: "/dashboard/portal/profile", icon: User, roles: ["member"] },
  { label: "My Attendance", href: "/dashboard/portal/attendance", icon: CalendarCheck, roles: ["member"] },
  { label: "My Giving", href: "/dashboard/portal/giving", icon: DollarSign, roles: ["member"] },
  { label: "Prayer Requests", href: "/dashboard/portal/prayer", icon: HeartHandshake, roles: ["member"] },
];

export default function SidebarNav({ role }: { role: string }) {
  const pathname = usePathname();

  function isLinkActive(item: NavLink) {
    const hrefPath = item.href.split("?")[0];
    if (hrefPath === "/dashboard") return pathname === "/dashboard";
    if (item.exact) return pathname === hrefPath;
    return pathname === hrefPath || pathname?.startsWith(hrefPath + "/");
  }

  // Determine which group should start open: whichever contains the active route
  const defaultOpenGroup = [...groups, settingsGroup].find((group) =>
    group.links.some((link) => !link.comingSoon && isLinkActive(link))
  )?.label;

  const [openGroup, setOpenGroup] = useState<string | undefined>(defaultOpenGroup);

  function toggleGroup(label: string) {
    setOpenGroup((prev) => (prev === label ? undefined : label));
  }

  function renderLink(item: NavLink, nested = false) {
    if (item.comingSoon) {
      return (
        <div
          key={item.label}
          className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-white/35 cursor-not-allowed"
        >
          <span className="flex items-center gap-2.5">
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </span>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/50">
            Soon
          </span>
        </div>
      );
    }

    const active = isLinkActive(item);

    return (
      <Link
        key={item.label}
        href={item.href}
        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
          active
            ? "bg-white text-[#252525] shadow-sm"
            : "text-white/70 hover:bg-white/10 hover:text-white"
        } ${nested ? "" : ""}`}
      >
        <item.icon className="h-3.5 w-3.5" />
        <span>{item.label}</span>
      </Link>
    );
  }

  function renderGroup(group: NavGroup) {
    if (!group.roles.includes(role)) return null;

    const visibleLinks = group.links.filter((link) => link.roles.includes(role) || link.comingSoon);
    if (visibleLinks.length === 0) return null;

    const isOpen = openGroup === group.label;
    const hasActiveChild = visibleLinks.some((link) => !link.comingSoon && isLinkActive(link));

    return (
      <div key={group.label}>
        <button
          type="button"
          onClick={() => toggleGroup(group.label)}
          className={`flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
            hasActiveChild || isOpen ? "bg-white/[0.08] text-white" : "text-white/80 hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          <span className="flex items-center gap-3">
            <group.icon className="h-5 w-5" />
            {group.label}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-white/50 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          />
        </button>

        <div
          className={`grid transition-all duration-200 ease-in-out ${
            isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="ml-[22px] mt-1 flex flex-col gap-0.5 border-l border-white/10 py-1 pl-4">
              {visibleLinks.map((link) => renderLink(link, true))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Determine if there are any visible items for this role
  const hasVisibleStandalone = standaloneItems.some((item) => item.roles.includes(role));
  const hasVisibleGroups = groups.some((group) =>
    group.roles.includes(role) && group.links.some((link) => link.roles.includes(role) || link.comingSoon)
  );
  const hasEvents = eventsItem.roles.includes(role);
  const hasAdminItems = role === "admin";
  const hasClerkItems = role === "clerk";
  const hasFinanceItems = role === "finance";
  const hasMemberPortalItems = role === "member" && memberPortalItems.length > 0;
  const hasAny = hasVisibleStandalone || hasVisibleGroups || hasEvents || hasAdminItems || hasClerkItems || hasFinanceItems || hasMemberPortalItems;

  if (!hasAny) {
    return (
      <nav className="flex flex-col gap-1.5 px-4 py-6">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-white/70 text-sm">
          Portal navigation coming soon
        </div>
      </nav>
    );
  }

  if (role === "finance") {
    return (
      <nav className="flex flex-col gap-1.5 px-4 py-6">
        {renderLink(financeItem)}
      </nav>
    );
  }

  return (
    <nav className="flex flex-col gap-1.5 px-4 py-6">
      {role === "member"
        ? memberPortalItems.map((item) => renderLink(item))
        : standaloneItems
            .filter((item) => item.roles.includes(role))
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                  isLinkActive(item)
                    ? "bg-white text-[#252525] shadow-sm"
                    : "text-white/80 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            ))}

      {renderGroup(peopleGroup)}
      {renderGroup(attendanceGroup)}
      {eventsItem.roles.includes(role) ? renderLink(eventsItem) : null}
      {renderGroup(communicationGroup)}

      {role === "admin" ? (
        <div className="mt-1 border-t border-white/10 pt-2">
          {renderLink(financeItem)}
          {renderLink(careItem)}
          {renderGroup(settingsGroup)}
        </div>
      ) : null}
      {role === "clerk" ? renderLink(clerkAddMember) : null}
    </nav>
  );
}