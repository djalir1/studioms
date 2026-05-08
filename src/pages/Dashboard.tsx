import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfMonth, endOfMonth, startOfDay } from "date-fns";
import { CalendarDays, Users, DollarSign, Briefcase, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { useStudio } from "@/hooks/useStudio";
import { RWF } from "@/lib/format";

const Stat = ({ icon: Icon, label, value, sub, accent }: any) => (
  <Card className={`p-5 ${accent ? "bg-gradient-to-br from-primary to-orange-600 border-0 text-primary-foreground" : "surface-card"}`}>
    <div className="flex items-start justify-between">
      <div>
        <div className={`text-xs uppercase tracking-widest font-semibold ${accent ? "opacity-80" : "text-muted-foreground"}`}>{label}</div>
        <div className="text-3xl font-bold mt-2">{value}</div>
        {sub && <div className={`text-xs mt-1 ${accent ? "opacity-80" : "text-muted-foreground"}`}>{sub}</div>}
      </div>
      <Icon className={`w-5 h-5 ${accent ? "" : "text-primary"}`} />
    </div>
  </Card>
);

const Dashboard = () => {
  const { studioName } = useStudio();
  const [stats, setStats] = useState({ today: 0, monthRevenue: 0, clients: 0, externalRevenue: 0, weekData: [] as any[], todays: [] as any[] });

  useEffect(() => {
    (async () => {
      const now = new Date();
      const todayStart = startOfDay(now).toISOString().slice(0, 10);
      const monthStart = startOfMonth(now).toISOString();
      const monthEnd = endOfMonth(now).toISOString();

      const monthStartDate = startOfMonth(now).toISOString().slice(0, 10);
      const monthEndDate = endOfMonth(now).toISOString().slice(0, 10);

      const [todayB, payments, clients, extJobs, todaysList] = await Promise.all([
        supabase.from("bookings").select("id", { count: "exact", head: true }).eq("booking_date", todayStart),
        supabase.from("payments").select("amount, paid_at").gte("paid_at", monthStart).lte("paid_at", monthEnd),
        supabase.from("clients").select("id", { count: "exact", head: true }),
        supabase.from("external_jobs").select("amount, job_date").gte("job_date", monthStartDate).lte("job_date", monthEndDate),
        supabase.from("bookings").select("*, clients(full_name)").eq("booking_date", todayStart).order("start_time"),
      ]);

      const bookingsRevenue = (payments.data ?? []).reduce((s, p) => s + Number(p.amount), 0);
      const externalRevenue = (extJobs.data ?? []).reduce((s, p) => s + Number(p.amount), 0);
      const monthRevenue = bookingsRevenue;

      const buckets: Record<string, number> = {};
      (payments.data ?? []).forEach((p) => {
        const d = format(new Date(p.paid_at), "MMM d");
        buckets[d] = (buckets[d] ?? 0) + Number(p.amount);
      });
      const weekData = Object.entries(buckets).slice(-7).map(([day, amount]) => ({ day, amount }));

      setStats({
        today: todayB.count ?? 0,
        monthRevenue,
        clients: clients.count ?? 0,
        externalRevenue,
        weekData,
        todays: todaysList.data ?? [],
      });
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{studioName}</h1>
        <p className="text-muted-foreground mt-1">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat icon={CalendarDays} label="Today's Bookings" value={stats.today} sub="scheduled" />
        <Stat icon={DollarSign} label="Bookings Revenue" value={RWF(stats.monthRevenue)} sub="this month" accent />
        <Stat icon={Users} label="Total Clients" value={stats.clients} />
        <Stat icon={Briefcase} label="Staff Work" value={RWF(stats.externalRevenue)} sub="from staff jobs" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="surface-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="font-semibold">Revenue this month</div>
              <div className="text-xs text-muted-foreground">Daily breakdown (RWF)</div>
            </div>
            <TrendingUp className="w-4 h-4 text-success" />
          </div>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={stats.weekData}>
                <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                  formatter={(v: any) => RWF(v)}
                />
                <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="surface-card p-6">
          <div className="font-semibold mb-4">Today's Schedule</div>
          <div className="space-y-2">
            {stats.todays.length === 0 && <div className="text-sm text-muted-foreground">No bookings today.</div>}
            {stats.todays.map((b: any) => (
              <div key={b.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <div className="text-sm font-medium">{b.clients?.full_name}</div>
                  <div className="text-xs text-muted-foreground">{b.service_name}</div>
                </div>
                <div className="text-sm font-semibold text-primary font-mono">{b.start_time?.slice(0, 5)}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
