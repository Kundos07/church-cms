"use client";

import { LineChart, Line, ResponsiveContainer } from "recharts";

interface SparklinePoint {
  date: string;
  present: number;
}

export default function DashboardSparkline({ data }: { data: SparklinePoint[] }) {
  if (data.length === 0) {
    return <div className="mt-4 text-sm text-zinc-400">No data yet</div>;
  }

  return (
    <div className="mt-2 h-16">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line type="monotone" dataKey="present" stroke="#252525" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
