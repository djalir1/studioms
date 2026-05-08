import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ScrollText,
  Search,
  Plus,
  Pencil,
  Trash2,
  Calendar as CalendarIcon,
  Users,
  CreditCard,
  Briefcase,
  Wrench,
  UserCog,
  Settings as SettingsIcon,
  FileText,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { RWF } from "@/lib/format";

const opStyles: Record<string, { label: string; cls: string; Icon: any }> = {
  INSERT: { label: "Created", cls: "bg-success/15 text-success border-success/30", Icon: Plus },
  UPDATE: { label: "Updated", cls: "bg-warning/15 text-warning border-warning/30", Icon: Pencil },
  DELETE: { label: "Deleted", cls: "bg-destructive/15 text-destructive border-destructive/30", Icon: Trash2 },
};

const tableMeta: Record<string, { label: string; Icon: any }> = {
  bookings: { label: "Booking", Icon: CalendarIcon },
  clients: { label: "Client", Icon: Users },
  payments: { label: "Payment", Icon: CreditCard },
  external_jobs: { label: "Staff Job", Icon: Briefcase },
  external_clients: { label: "Staff Client", Icon: Users },
  external_services: { label: "Staff Service", Icon: Wrench },
  external_workers: { label: "Worker", Icon: UserCog },
  external_payments: { label: "Staff Payment", Icon: CreditCard },
  services: { label: "Service", Icon: Wrench },
  studio_settings: { label: "Studio Settings", Icon: SettingsIcon },
  user_roles: { label: "User Role", Icon: UserCog },
  profiles: { label: "Profile", Icon: Users },
};

const summarize = (tableName: string, changes: any): string => {
  if (!changes) return "—";
  const c = changes;
  switch (tableName) {
    case "bookings":
      return `${c.service_name ?? "Booking"} on ${c.booking_date ?? ""} ${c.start_time?.slice(0, 5) ?? ""} • ${RWF(c.amount)} • ${c.payment_status ?? ""}`;
    case "clients":
    case "external_clients":
      return `${c.full_name ?? ""}${c.phone ? ` • ${c.phone}` : ""}${c.email ? ` • ${c.email}` : ""}`;
    case "payments":
    case "external_payments":
      return `${RWF(c.amount)} via ${c.method ?? "—"}`;
    case "external_jobs":
      return `${c.service_name ?? "Job"} on ${c.job_date ?? ""} • ${RWF(c.amount)} • ${c.payment_status ?? ""}`;
    case "external_services":
    case "services":
      return `${c.name ?? ""} • ${RWF(c.default_price ?? c.price ?? 0)}`;
    case "external_workers":
      return `${c.full_name ?? ""}${c.role ? ` • ${c.role}` : ""}`;
    case "studio_settings":
      return `Studio name: ${c.studio_name ?? "—"}`;
    case "user_roles":
      return `Role: ${c.role ?? "—"}`;
    default:
      return c.full_name ?? c.name ?? c.id ?? "Record";
  }
};

const Logs = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [op, setOp] = useState<string>("all");
  const [tableFilter, setTableFilter] = useState<string>("all");
  const [detail, setDetail] = useState<any | null>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    setLogs(data ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    return logs.filter((l) => {
      if (op !== "all" && l.action !== op) return false;
      if (tableFilter !== "all" && l.table_name !== tableFilter) return false;
      if (search) {
        const hay = `${l.user_email ?? ""} ${l.table_name} ${JSON.stringify(l.changes ?? {})}`.toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [logs, op, tableFilter, search]);

  const grouped = useMemo(() => {
    const groups: Record<string, any[]> = {};
    filtered.forEach((l) => {
      const key = format(new Date(l.created_at), "EEEE, MMMM d, yyyy");
      (groups[key] ||= []).push(l);
    });
    return groups;
  }, [filtered]);

  const tables = useMemo(
    () => Array.from(new Set(logs.map((l) => l.table_name))).sort(),
    [logs]
  );

  const stats = useMemo(() => ({
    total: logs.length,
    created: logs.filter((l) => l.action === "INSERT").length,
    updated: logs.filter((l) => l.action === "UPDATE").length,
    deleted: logs.filter((l) => l.action === "DELETE").length,
  }), [logs]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ScrollText className="w-7 h-7 text-primary" /> History & Logs
          </h1>
          <p className="text-muted-foreground mt-1">Every meaningful change across the studio is recorded here</p>
        </div>
        <Button variant="outline" onClick={load}>Refresh</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="surface-card p-4">
          <div className="text-xs uppercase text-muted-foreground tracking-wider">Total Activity</div>
          <div className="text-2xl font-bold mt-1">{stats.total}</div>
        </Card>
        <Card className="surface-card p-4">
          <div className="text-xs uppercase text-success tracking-wider">Created</div>
          <div className="text-2xl font-bold mt-1">{stats.created}</div>
        </Card>
        <Card className="surface-card p-4">
          <div className="text-xs uppercase text-warning tracking-wider">Updated</div>
          <div className="text-2xl font-bold mt-1">{stats.updated}</div>
        </Card>
        <Card className="surface-card p-4">
          <div className="text-xs uppercase text-destructive tracking-wider">Deleted</div>
          <div className="text-2xl font-bold mt-1">{stats.deleted}</div>
        </Card>
      </div>

      <Card className="surface-card p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by user, table or content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={op} onValueChange={setOp}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              <SelectItem value="INSERT">Created</SelectItem>
              <SelectItem value="UPDATE">Updated</SelectItem>
              <SelectItem value="DELETE">Deleted</SelectItem>
            </SelectContent>
          </Select>
          <Select value={tableFilter} onValueChange={setTableFilter}>
            <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sections</SelectItem>
              {tables.map((t) => (
                <SelectItem key={t} value={t}>{tableMeta[t]?.label ?? t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <div className="space-y-6">
        {loading && <div className="text-center py-12 text-muted-foreground">Loading activity...</div>}
        {!loading && filtered.length === 0 && (
          <Card className="surface-card p-12 text-center text-muted-foreground">No activity matches your filters.</Card>
        )}
        {Object.entries(grouped).map(([day, items]) => (
          <div key={day}>
            <div className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2 px-1">{day}</div>
            <Card className="surface-card divide-y divide-border/60">
              {items.map((l) => {
                const opCfg = opStyles[l.action] ?? { label: l.action, cls: "", Icon: FileText };
                const tMeta = tableMeta[l.table_name] ?? { label: l.table_name, Icon: FileText };
                const TIcon = tMeta.Icon;
                const OpIcon = opCfg.Icon;
                return (
                  <button
                    key={l.id}
                    onClick={() => setDetail(l)}
                    className="w-full text-left flex items-start gap-3 p-4 hover:bg-muted/30 transition"
                  >
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <TIcon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className={opCfg.cls}>
                          <OpIcon className="w-3 h-3 mr-1" /> {opCfg.label}
                        </Badge>
                        <span className="font-medium">{tMeta.label}</span>
                        <span className="text-xs text-muted-foreground">
                          by <span className="text-foreground">{l.user_email ?? "system"}</span>
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1 truncate">
                        {summarize(l.table_name, l.changes)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono text-muted-foreground">
                        {format(new Date(l.created_at), "HH:mm:ss")}
                      </div>
                      <div className="text-[10px] text-muted-foreground/70 mt-0.5">
                        {formatDistanceToNow(new Date(l.created_at), { addSuffix: true })}
                      </div>
                    </div>
                  </button>
                );
              })}
            </Card>
          </div>
        ))}
      </div>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Activity Details</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs text-muted-foreground uppercase">Action</div>
                  <div className="font-medium">{opStyles[detail.action]?.label ?? detail.action}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">Section</div>
                  <div className="font-medium">{tableMeta[detail.table_name]?.label ?? detail.table_name}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">User</div>
                  <div className="font-medium">{detail.user_email ?? "system"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">When</div>
                  <div className="font-medium">{format(new Date(detail.created_at), "PPpp")}</div>
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground uppercase mb-1">Summary</div>
                <div>{summarize(detail.table_name, detail.changes)}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground uppercase mb-1">Raw Data</div>
                <pre className="bg-muted/40 p-3 rounded-lg text-xs overflow-auto max-h-72 font-mono">
                  {JSON.stringify(detail.changes, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Logs;
