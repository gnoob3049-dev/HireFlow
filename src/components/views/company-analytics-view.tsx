"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Users,
  Trophy,
  Clock,
  Percent,
  Briefcase,
  TrendingUp,
  Filter,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { useAppStore } from "@/stores/app-store";
import { api, type Analytics } from "@/lib/api-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatCard } from "@/components/shared/stat-card";
import { LoadingState, EmptyState } from "@/components/shared/empty-state";
import { stageLabel } from "@/components/shared/stage-badge";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";

const STAGE_COLORS: Record<string, string> = {
  applied: "#94a3b8",
  screening: "#2563eb",
  interview: "#7c3aed",
  offer: "#f59e0b",
  hired: "#10b981",
  rejected: "#e11d48",
};

export function CompanyAnalyticsView() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ analytics: Analytics }>("/api/analytics/company");
      setAnalytics(res.analytics);
    } catch (err) {
      toast.error("Failed to load analytics");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  if (loading) {
    return <LoadingState label="Loading analytics..." />;
  }

  if (!analytics) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="No analytics available"
        description="Analytics will appear here once you have data."
      />
    );
  }

  const funnelData = analytics.stageFunnel.map((d) => ({
    stage: stageLabel(d.stage as Parameters<typeof stageLabel>[0]),
    count: d.count,
  }));

  const pieData = Object.entries(analytics.stageCounts)
    .filter(([, count]) => count > 0)
    .map(([stage, count]) => ({
      name: stageLabel(stage as Parameters<typeof stageLabel>[0]),
      value: count,
      stage,
    }));

  const areaData = analytics.applicantsOverTime.map((d) => ({
    date: d.date.slice(5), // MM-DD
    fullDate: d.date,
    count: d.count,
  }));

  const maxFunnel = Math.max(...funnelData.map((d) => d.count), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your hiring performance and pipeline health.
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard
          label="Total Applicants"
          value={analytics.totalApplicants}
          icon={Users}
          accent="blue"
        />
        <StatCard
          label="Hired Rate"
          value={`${analytics.hiredRate}%`}
          icon={Trophy}
          accent="violet"
        />
        <StatCard
          label="Avg Time-to-Hire"
          value={`${analytics.avgTimeToHire}d`}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="Conversion Rate"
          value={`${analytics.conversionRate}%`}
          icon={Percent}
          accent="green"
        />
        <StatCard
          label="Active Jobs"
          value={analytics.jobsActive}
          icon={Briefcase}
          accent="blue"
        />
        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Top Source
                </p>
                <p className="mt-1 truncate text-lg font-bold tracking-tight">
                  {analytics.topSource}
                </p>
                <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <TrendingUp className="h-3 w-3" />
                  Most applicants by job
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                <Filter className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Applicants over time */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Applicants over time</CardTitle>
            <CardDescription>Last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            {areaData.every((d) => d.count === 0) ? (
              <EmptyState
                icon={TrendingUp}
                title="No applicants in the last 30 days"
                description="Once candidates apply, you'll see a trend here."
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={areaData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <defs>
                      <linearGradient id="applicantsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                      interval={4}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                      labelFormatter={(_, payload) => {
                        const fullDate = payload?.[0]?.payload?.fullDate;
                        return fullDate ? formatDate(fullDate) : "";
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#2563eb"
                      strokeWidth={2}
                      fill="url(#applicantsGrad)"
                      name="Applicants"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pipeline funnel */}
        <Card>
          <CardHeader>
            <CardTitle>Pipeline funnel</CardTitle>
            <CardDescription>Applicants per pipeline stage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={funnelData}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="stage"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} name="Applicants">
                    {funnelData.map((entry, idx) => {
                      const stages = ["applied", "screening", "interview", "offer", "hired"];
                      const stageKey = stages[idx];
                      return (
                        <Cell key={idx} fill={STAGE_COLORS[stageKey] ?? "#2563eb"} />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Funnel as percentage bars for visual */}
            <div className="mt-4 space-y-2">
              {funnelData.map((d, i) => {
                const stages = ["applied", "screening", "interview", "offer", "hired"];
                const stageKey = stages[i];
                const pct = maxFunnel > 0 ? (d.count / maxFunnel) * 100 : 0;
                return (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-20 text-muted-foreground">{d.stage}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: STAGE_COLORS[stageKey] ?? "#2563eb",
                        }}
                      />
                    </div>
                    <span className="w-8 text-right tabular-nums">{d.count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Stage distribution donut */}
        <Card>
          <CardHeader>
            <CardTitle>Stage distribution</CardTitle>
            <CardDescription>All candidates by current stage</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No data yet"
                description="No applications to display."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      nameKey="name"
                    >
                      {pieData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={STAGE_COLORS[entry.stage] ?? "#94a3b8"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ fontSize: "12px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
