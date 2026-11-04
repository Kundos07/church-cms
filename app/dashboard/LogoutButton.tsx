"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabase/client";
import { LogOut, Loader2 } from "lucide-react";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await supabaseBrowserClient.auth.signOut();
    } catch {
      // ignore
    } finally {
      setLoading(false);
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button
      onClick={handleLogout}
      aria-label="Sign out"
      className="flex h-10 w-10 items-center justify-center gap-2 rounded-xl bg-[#252525] px-3 py-3 text-white transition-colors hover:bg-[#9c4d3c] sm:h-auto sm:w-auto sm:px-4 sm:py-2"
      disabled={loading}
    >
      {loading ? <Loader2 className="animate-spin" size={16} /> : <LogOut size={16} />}
      <span className="hidden text-sm font-medium sm:inline">Sign out</span>
    </button>
  );
}

