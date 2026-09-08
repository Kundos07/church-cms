"use client";

import { Download } from "lucide-react";

interface AttendanceExportRecord {
  service_date: string;
  present: boolean;
  members: { full_name: string | null } | null;
  departments: { name: string | null } | null;
}

interface ExportAttendanceButtonProps {
  attendanceRecords: AttendanceExportRecord[];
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

export default function ExportAttendanceButton({ attendanceRecords }: ExportAttendanceButtonProps) {
  function handleExport() {
    const headers = ["Service Date", "Member", "Department", "Status"];
    const rows = attendanceRecords.map((record) => [
      escapeCsvValue(record.service_date),
      escapeCsvValue(record.members?.full_name ?? null),
      escapeCsvValue(record.departments?.name ?? null),
      escapeCsvValue(record.present ? "Present" : "Absent"),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-export-${new Date().toISOString().slice(0, 10)}.csv`;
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

