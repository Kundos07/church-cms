"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle, AlertCircle, Loader2, Upload } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface ChurchLogoFormProps {
  churchId: string;
  currentLogoUrl: string | null;
  churchName: string;
}

export default function ChurchLogoForm({ churchId, currentLogoUrl, churchName }: ChurchLogoFormProps) {
  const router = useRouter();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(currentLogoUrl);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleUpload() {
    if (!logoFile) return;

    setError(null);
    setSuccess(false);
    setIsLoading(true);

    try {
      const fileName = `${churchId}_${Date.now()}_${logoFile.name.replace(/\s+/g, "_")}`;

      const { error: uploadError } = await supabaseBrowserClient
        .storage
        .from("church-logos")
        .upload(fileName, logoFile);

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } = await supabaseBrowserClient
        .storage
        .from("church-logos")
        .getPublicUrl(fileName);

      const { error: updateError } = await supabaseBrowserClient
        .from("churches")
        .update({ logo_url: publicUrlData.publicUrl })
        .eq("id", churchId);

      if (updateError) {
        throw updateError;
      }

      setSuccess(true);
      setLogoFile(null);
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to upload logo.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-100 bg-white p-8 shadow-xl shadow-zinc-200/50">
      <h2 className="mb-1 text-lg font-semibold text-[#252525]">Church Logo</h2>
      <p className="mb-4 text-sm text-zinc-600">
        Upload a square image (at least 512x512px recommended) &mdash; it will appear in your sidebar and login page.
      </p>

      {error ? (
        <div className="mb-4 rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div className="mb-4 rounded-md bg-emerald-50 border border-emerald-100 p-3 text-emerald-700 flex items-center gap-2">
          <CheckCircle size={18} />
          <span>Logo updated successfully.</span>
        </div>
      ) : null}

      <div className="mb-4 flex items-center gap-4">
        {logoPreview ? (
          <img
            src={logoPreview}
            alt={churchName}
            className="h-20 w-20 rounded-2xl border border-zinc-200 object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <Building2 size={32} />
          </div>
        )}
        <div className="text-sm text-zinc-500">
          {logoPreview ? "Current logo" : "No logo uploaded yet"}
        </div>
      </div>

      <input
        id="logo"
        type="file"
        accept="image/*"
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          if (file) {
            setLogoFile(file);
            setLogoPreview(URL.createObjectURL(file));
          }
        }}
        className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
      />

      <button
        type="button"
        onClick={handleUpload}
        disabled={isLoading || !logoFile}
        className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
      >
        {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
        <span>{isLoading ? "Uploading…" : "Upload Logo"}</span>
      </button>
    </div>
  );
}
