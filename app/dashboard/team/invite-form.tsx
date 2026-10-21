"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Department {
  id: string;
  name: string;
}

interface InviteFormProps {
  departments: Department[];
}

export default function InviteForm({ departments }: InviteFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("clerk");
  const [departmentId, setDepartmentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const response = await fetch("/api/team/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        email,
        phone,
        role,
        departmentId: role === "dept_head" ? departmentId : "",
      }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      setMessage(result.error || "Unable to send invite.");
      setIsError(true);
      setLoading(false);
      return;
    }

    setFullName("");
    setEmail("");
    setPhone("");
    setRole("clerk");
    setDepartmentId("");
    setMessage("Invite sent successfully.");
    setIsError(false);
    setLoading(false);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="w-full rounded-3xl border border-zinc-200 bg-zinc-50 p-5 shadow-sm sm:max-w-md">
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-zinc-700" htmlFor="fullName">
          Full name
        </label>
        <input
          id="fullName"
          type="text"
          required
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className="w-full rounded-2xl border border-zinc-300 px-4 py-3 text-sm outline-none ring-0 transition focus:border-[#252525]"
          placeholder="e.g. Adebayo Johnson"
        />
      </div>

      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-zinc-700" htmlFor="email">
          Email address
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-2xl border border-zinc-300 px-4 py-3 text-sm outline-none ring-0 transition focus:border-[#252525]"
          placeholder="team-member@example.com"
        />
      </div>

      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-zinc-700" htmlFor="phone">
          Phone number
        </label>
        <input
          id="phone"
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className="w-full rounded-2xl border border-zinc-300 px-4 py-3 text-sm outline-none ring-0 transition focus:border-[#252525]"
          placeholder="08012345678"
        />
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700" htmlFor="role">
            Role
          </label>
          <select
            id="role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            className="w-full rounded-2xl border border-zinc-300 px-4 py-3 text-sm outline-none transition focus:border-[#252525]"
          >
            <option value="clerk">Clerk</option>
            <option value="dept_head">Department Head</option>
            <option value="finance">Finance</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {role === "dept_head" ? (
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700" htmlFor="department">
              Department
            </label>
            <select
              id="department"
              required
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
              className="w-full rounded-2xl border border-zinc-300 px-4 py-3 text-sm outline-none transition focus:border-[#252525]"
            >
              <option value="">Select department</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="rounded-2xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4d3c] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? "Sending..." : "Send invite"}
      </button>
      {message ? (
        <p className={`mt-3 text-sm ${isError ? "text-red-600" : "text-emerald-600"}`}>{message}</p>
      ) : null}
    </form>
  );
}