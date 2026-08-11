"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Menu, X } from "lucide-react";
import SidebarNav from "./SidebarNav";

export default function MobileSidebarWrapper({ role }: { role: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Mobile hamburger button — only visible below lg breakpoint */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed left-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-xl bg-[#1F3A5F] text-white shadow-lg lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      {/* Overlay backdrop — only shows when sidebar is open on mobile */}
      {isOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      ) : null}

      {/* Sidebar itself */}
      <aside
        className={`fixed left-0 top-0 z-50 h-full w-60 bg-[#1F3A5F] text-white shadow-xl shadow-zinc-900/10 transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-6">
            <Link
              href="/dashboard"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 text-lg font-semibold text-white"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#B8860B]">
                <Building2 className="h-5 w-5" />
              </div>
              Church CMS
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-white/70 hover:text-white lg:hidden"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>
          <div onClick={() => setIsOpen(false)}>
            <SidebarNav role={role} />
          </div>
        </div>
      </aside>
    </>
  );
}