import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ChurchLogoForm from "./church-logo-form";

export default async function ChurchSettingsPage() {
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
    .select("role, church_id")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const { data: church, error: churchError } = await supabase
    .from("churches")
    .select("id, name, logo_url")
    .eq("id", profile.church_id)
    .single();

  if (churchError || !church) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <div className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Settings</div>
        <h1 className="mt-2 text-3xl font-semibold text-[#252525]">Church Settings</h1>
        <p className="mt-2 text-sm text-zinc-600">Manage your church's branding and identity.</p>
      </div>

      <ChurchLogoForm churchId={church.id} currentLogoUrl={church.logo_url} churchName={church.name} />
    </div>
  );
}
