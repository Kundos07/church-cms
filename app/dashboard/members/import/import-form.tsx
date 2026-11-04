"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Upload, AlertCircle, FileSpreadsheet, ArrowRight } from "lucide-react";
import Papa from "papaparse";
import { supabaseBrowserClient } from "@/lib/supabase/client";

interface Department {
  id: string;
  name: string;
}

interface ParsedRow {
  [key: string]: string | undefined;
}

interface ImportRowData {
  full_name: string;
  phone: string | null;
  email: string | null;
  status: string;
  address: string | null;
  date_of_birth: string | null;
  department_id: string | null;
}

interface ValidationResult {
  rowNumber: number;
  data: ImportRowData;
  errors: string[];
  valid: boolean;
}

interface ImportFormProps {
  departments: Department[];
}

const VALID_STATUSES = ["visitor", "new_convert", "active", "inactive", "transferred"];

function normalizeHeader(value?: string) {
  return (value ?? "").trim().toLowerCase();
}

function normalizeStatus(value?: string) {
  const normalized = (value ?? "").trim().toLowerCase();
  return VALID_STATUSES.includes(normalized) ? normalized : "active";
}

export default function ImportForm({ departments }: ImportFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const validRows = useMemo(() => validationResults.filter((row) => row.valid), [validationResults]);
  const invalidRows = useMemo(() => validationResults.filter((row) => !row.valid), [validationResults]);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null;
    setFile(selectedFile);
    setError(null);
    setSuccessMessage(null);
    setValidationResults([]);
    setParsedRows([]);

    if (!selectedFile) {
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setError("Please choose a .csv file.");
      return;
    }

    setIsParsing(true);

    Papa.parse<ParsedRow>(selectedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = (results.data ?? []) as ParsedRow[];
        const normalizedRows = rows.filter((row) => Object.values(row).some((value) => value && String(value).trim() !== ""));
        const validations = normalizedRows.map((row, index) => {
          const errors: string[] = [];
          const fullName = String(row["Full Name"] ?? row["full name"] ?? row["full_name"] ?? "").trim();
          const phone = String(row["Phone"] ?? row["phone"] ?? "").trim();
          const email = String(row["Email"] ?? row["email"] ?? "").trim();
          const statusValue = String(row["Status"] ?? row["status"] ?? "").trim();
          const address = String(row["Address"] ?? row["address"] ?? "").trim();
          const dateOfBirth = String(row["Date of Birth"] ?? row["date of birth"] ?? row["date_of_birth"] ?? "").trim();
          const departmentName = String(row["Department"] ?? row["department"] ?? "").trim();

          if (!fullName) {
            errors.push("Full Name is required");
          }

          const normalizedStatus = normalizeStatus(statusValue);
          const departmentMatch = departments.find(
            (department) => department.name.toLowerCase() === departmentName.toLowerCase()
          );

          const normalizedRow = {
            full_name: fullName,
            phone: phone || null,
            email: email || null,
            status: normalizedStatus,
            address: address || null,
            date_of_birth: dateOfBirth || null,
            department_id: departmentMatch?.id ?? null,
          };

          return {
            rowNumber: index + 2,
            data: normalizedRow,
            errors,
            valid: errors.length === 0,
          };
        });

        setParsedRows(normalizedRows);
        setValidationResults(validations);
        setIsParsing(false);
      },
      error: () => {
        setError("Unable to parse the selected CSV file.");
        setIsParsing(false);
      },
    });
  }

  async function handleImport() {
    if (!validRows.length) {
      setError("No valid rows to import.");
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setIsImporting(true);

    try {
      const { error: insertError } = await supabaseBrowserClient
        .from("members")
        .insert(validRows.map((row) => row.data));

      if (insertError) {
        throw insertError;
      }

      setSuccessMessage(`${validRows.length} members imported successfully.`);
      setParsedRows([]);
      setValidationResults([]);
      setFile(null);
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to import members.");
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-100 bg-white p-8 shadow-xl shadow-zinc-200/50">
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#252525]/10 text-[#252525]">
            <Upload size={24} />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-[#252525]">Import CSV file</h2>
          <p className="mt-2 text-sm text-zinc-600">Upload a CSV containing member details. Expected columns: Full Name, Phone, Email, Status, Address, Date of Birth, Department.</p>
          <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#252525] bg-white px-4 py-3 text-sm font-semibold text-[#252525] transition hover:bg-zinc-50">
            <FileSpreadsheet size={16} />
            Choose CSV File
            <input type="file" accept=".csv" className="sr-only" onChange={handleFileChange} />
          </label>
          {file ? <p className="mt-3 text-sm text-zinc-600">Selected: {file.name}</p> : null}
        </div>

        {error ? (
          <div className="mt-5 rounded-md border border-red-100 bg-red-50 p-3 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle size={18} className="text-red-700" />
            <span>{error}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div className="mt-5 rounded-md border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700 flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-700" />
            <span>{successMessage}</span>
          </div>
        ) : null}

        {isParsing ? (
          <div className="mt-5 flex items-center justify-center gap-2 text-sm text-zinc-600">
            <Loader2 className="animate-spin" size={18} />
            Parsing CSV file&hellip;
          </div>
        ) : null}
      </div>

      {validationResults.length > 0 ? (
        <div className="rounded-2xl border border-zinc-100 bg-white p-8 shadow-xl shadow-zinc-200/50">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-[#252525]">Preview</h2>
              <p className="mt-1 text-sm text-zinc-600">{parsedRows.length} rows found &bull; {validRows.length} valid &bull; {invalidRows.length} invalid</p>
            </div>
            <button
              type="button"
              onClick={handleImport}
              disabled={isImporting || validRows.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:opacity-60"
            >
              {isImporting ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />}
              <span>{isImporting ? "Importing…" : `Import ${validRows.length} Members`}</span>
            </button>
          </div>

          {invalidRows.length > 0 ? (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4">
              <h3 className="text-sm font-semibold text-red-700">Validation issues</h3>
              <ul className="mt-2 space-y-1 text-sm text-red-700">
                {invalidRows.map((row) => (
                  <li key={row.rowNumber}>{`Row ${row.rowNumber}: ${row.errors.join(", ")}`}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="overflow-x-auto rounded-2xl border border-zinc-200">
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Row</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Full Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Department</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white">
                {validationResults.slice(0, 10).map((row) => (
                  <tr key={row.rowNumber} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 text-zinc-700">{row.rowNumber}</td>
                    <td className="px-4 py-3 text-zinc-900">{row.data.full_name || "—"}</td>
                    <td className="px-4 py-3 text-zinc-700">{row.data.email || "—"}</td>
                    <td className="px-4 py-3 text-zinc-700">{row.data.status || "—"}</td>
                    <td className="px-4 py-3 text-zinc-700">{departments.find((department) => department.id === row.data.department_id)?.name || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}

