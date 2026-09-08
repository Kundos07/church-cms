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
    <div className={`${inter.className} min-h-screen bg-zinc-50`}>
      <div className="relative flex">
        <MobileSidebarWrapper role={profile.role} churchName={churchName} logoUrl={churchLogoUrl} />

        <main className="flex-1 min-h-screen px-6 py-6 lg:ml-60">
          <div className="mb-6 mt-12 flex flex-col gap-3 rounded-2xl bg-white/80 px-6 py-4 shadow-xl shadow-zinc-200/50 backdrop-blur-sm border border-zinc-100 lg:mt-0">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500">Welcome</p>
                <h1 className="text-2xl font-semibold text-[#252525]">{churchName}</h1>
                <p className="text-sm text-zinc-500">
                  {profile.full_name} Â· <span className="capitalize">{profile.role}</span>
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
