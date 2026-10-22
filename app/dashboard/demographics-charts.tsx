"use client";

import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from "recharts";

interface ChartDatum {
  name: string;
  value: number;
}

interface DemographicsChartsProps {
  genderData: ChartDatum[];
  maritalData: ChartDatum[];
  ageData: ChartDatum[];
}

const DEMOGRAPHICS_COLORS = ["#2F7F79", "#B65F4A", "#D9A441", "#6B8F71", "#7A5C8E"];
const UNSPECIFIED_COLOR = "#94a3b8";

export default function DemographicsCharts({ genderData, maritalData, ageData }: DemographicsChartsProps) {
  const hasAnyData = genderData.length > 0 || maritalData.length > 0 || ageData.length > 0;

  if (!hasAnyData) {
    return <p className="text-sm text-zinc-500">No demographic data recorded yet.</p>;
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div>
        <div className="mb-2 text-center text-xs font-semibold uppercase tracking-[0.1em] text-zinc-400">Gender</div>
        {genderData.length === 0 ? (
          <p className="text-center text-sm text-zinc-400">No data</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={genderData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} label>
                {genderData.map((datum, i) => (
                  <Cell key={i} fill={datum.name === "Not specified" ? UNSPECIFIED_COLOR : DEMOGRAPHICS_COLORS[i % DEMOGRAPHICS_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      <div>
        <div className="mb-2 text-center text-xs font-semibold uppercase tracking-[0.1em] text-zinc-400">Marital Status</div>
        {maritalData.length === 0 ? (
          <p className="text-center text-sm text-zinc-400">No data</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={maritalData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} label>
                {maritalData.map((datum, i) => (
                  <Cell key={i} fill={datum.name === "Not specified" ? UNSPECIFIED_COLOR : DEMOGRAPHICS_COLORS[i % DEMOGRAPHICS_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      <div>
        <div className="mb-2 text-center text-xs font-semibold uppercase tracking-[0.1em] text-zinc-400">Age Groups</div>
        {ageData.length === 0 ? (
          <p className="text-center text-sm text-zinc-400">No data</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={ageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#252525" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
