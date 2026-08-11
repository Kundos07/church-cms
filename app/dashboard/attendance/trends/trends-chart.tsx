"use client";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface OverallPoint {
  date: string;
  present: number;
  total: number;
}

interface TrendsChartProps {
  overallData: OverallPoint[];
  departmentData: Record<string, string | number>[];
  departmentNames: string[];
}

const DEPARTMENT_COLORS = ["#1F3A5F", "#B8860B", "#0EA5E9", "#10B981", "#EF4444", "#8B5CF6", "#F59E0B"];

function formatDateLabel(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function TrendsChart({ overallData, departmentData, departmentNames }: TrendsChartProps) {
  if (overallData.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center shadow-xl shadow-zinc-200/50">
        <h2 className="text-xl font-semibold text-[#1F3A5F]">No attendance data yet</h2>
        <p className="mt-2 text-sm text-zinc-600">Trends will appear here once attendance has been recorded for at least one service.</p>
      </div>
    );
  }

  const chartData = overallData.map((d) => ({ ...d, label: formatDateLabel(d.date) }));
  const deptChartData = departmentData.map((d) => ({ ...d, label: formatDateLabel(d.date as string) }));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50">
        <h2 className="mb-4 text-lg font-semibold text-[#1F3A5F]">Overall attendance</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#71717a" }} />
            <YAxis tick={{ fontSize: 12, fill: "#71717a" }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: "1px solid #e4e4e7", fontSize: 13 }}
            />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            <Line type="monotone" dataKey="present" name="Present" stroke="#1F3A5F" strokeWidth={2.5} dot={{ r: 4 }} />
            <Line type="monotone" dataKey="total" name="Total tracked" stroke="#B8860B" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-xl shadow-zinc-200/50">
        <h2 className="mb-4 text-lg font-semibold text-[#1F3A5F]">Attendance by department</h2>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={deptChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#71717a" }} />
            <YAxis tick={{ fontSize: 12, fill: "#71717a" }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: "1px solid #e4e4e7", fontSize: 13 }}
            />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            {departmentNames.map((name, i) => (
              <Bar key={name} dataKey={name} fill={DEPARTMENT_COLORS[i % DEPARTMENT_COLORS.length]} radius={[4, 4, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}