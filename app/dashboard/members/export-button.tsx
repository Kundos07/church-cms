"use client";

import { Download } from "lucide-react";

interface MemberExportRow {
  full_name: string;
  phone: string | null;
  email: string | null;
  status: string | null;
  address: string | null;
  date_of_birth: string | null;
  departments: { name: string } | { name: string }[] | null;
}

interface ExportButtonProps {
  members: MemberExportRow[];
}

function escapeCsvValue(value: string | null | undefined) {
  if (value === null || value === undefined) {
    return "";
  }

  const stringValue = String(value);
  if (stringValue.includes(",") || stringValue.includes('"') || stringValue.includes("\n")) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
}

export default function ExportButton({ members }: ExportButtonProps) {
  function handleExport() {
    const headers = ["Full Name", "Phone", "Email", "Status", "Address", "Date of Birth", "Department"];
    const rows = members.map((member) => [
      escapeCsvValue(member.full_name),
      escapeCsvValue(member.phone),
      escapeCsvValue(member.email),
      escapeCsvValue(member.status),
      escapeCsvValue(member.address),
      escapeCsvValue(member.date_of_birth),
      escapeCsvValue(
        Array.isArray(member.departments)
          ? member.departments[0]?.name ?? null
          : member.departments?.name ?? null
      ),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `members-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      className="inline-flex items-center gap-2 rounded-xl border border-[#252525] bg-white px-4 py-3 text-sm font-semibold text-[#252525] transition hover:bg-zinc-50"
    >
      <Download size={16} />
      Export CSV
    </button>
  );
}

