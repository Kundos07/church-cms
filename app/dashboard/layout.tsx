import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Inter } from "next/font/google";
import MobileSidebarWrapper from "./MobileSidebarWrapper";
import LogoutButton from "./LogoutButton";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const inter = Inter({ subsets: ["latin"] });

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, churches(name, logo_url)")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/login");
  }

  const churchData = profile.churches as unknown as { name: string; logo_url: string | null } | null;
  const churchName = churchData?.name ?? "Church CMS";
  const churchLogoUrl = churchData?.logo_url ?? null;

  return (
    <div className={`${inter.className} min-h-screen bg-canvas`}>
      <div className="relative flex">
        <MobileSidebarWrapper role={profile.role} churchName={churchName} logoUrl={churchLogoUrl} />

        <main className="flex-1 min-h-screen px-4 py-4 sm:px-6 sm:py-6 lg:ml-60">
          <div className="mb-4 ml-14 flex flex-col gap-3 rounded-2xl border border-zinc-100 bg-white/80 px-4 py-3 shadow-xl shadow-zinc-200/50 backdrop-blur-sm sm:px-6 sm:py-4 lg:mb-6 lg:ml-0">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="hidden text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500 sm:block">Welcome</p>
                <h1 className="truncate text-base font-semibold text-ink sm:text-2xl">{churchName}</h1>
                <p className="truncate text-xs text-zinc-500 sm:text-sm">
                  {profile.full_name} &middot; <span className="capitalize">{profile.role}</span>
                </p>
              </div>
              <LogoutButton />
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
