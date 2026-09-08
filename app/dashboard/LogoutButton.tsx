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
      className="flex items-center gap-2 bg-[#252525] text-white px-4 py-2 rounded-xl hover:bg-[#9c4d3c] transition-colors"
      disabled={loading}
    >
      {loading ? <Loader2 className="animate-spin" size={16} /> : <LogOut size={16} />}
      <span className="text-sm font-medium">Sign out</span>
    </button>
  );
}

