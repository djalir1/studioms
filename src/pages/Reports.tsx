import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, FileBarChart, Loader2 } from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { newPdf, pdfTable } from "@/lib/pdf";
import { toast } from "sonner";
import { useStudio } from "@/hooks/useStudio";
import { RWF } from "@/lib/format";

type Preview = { head: string[]; body: any[][]; totalLine: string };

const Reports = () => {
  const { studioName } = useStudio();
  const [from, setFrom] = useState(format(startOfMonth(new Date()), "yyyy-MM-dd"));
  const [to, setTo] = useState(format(endOfMonth(new Date()), "yyyy-MM-dd"));
  const [type, setType] = useState("bookings");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<Preview>({ head: [], body: [], totalLine: "" });

  const fetchPreview = async () => {
    setLoading(true);
    try {
      let head: string[] = [];
      let body: any[][] = [];
      let totalLine = "";

      if (type === "bookings") {
        const { data } = await supabase.from("bookings")
          .select("*, clients(full_name)")
          .gte("booking_date", from).lte("booking_date", to)
          .order("booking_date");
        head = ["Date", "Time", "Client", "Service", "Status", "Amount"];
        body = (data ?? []).map((b: any) => [
          format(new Date(b.booking_date), "MMM d, yyyy"),
          b.start_time?.slice(0, 5),
          b.clients?.full_name,
          b.service_name ?? "—",
          b.status,
          RWF(b.amount),
        ]);
        const total = (data ?? []).reduce((s: number, b: any) => s + Number(b.amount), 0);
        totalLine = `Total: ${data?.length ?? 0} bookings — ${RWF(total)}`;
      } else if (type === "payments") {
        const { data } = await supabase.from("payments")
          .select("*, bookings(clients(full_name))")
          .gte("paid_at", `${from}T00:00:00`).lte("paid_at", `${to}T23:59:59`);
        head = ["Date", "Client", "Method", "Amount"];
        body = (data ?? []).map((p: any) => [
          format(new Date(p.paid_at), "MMM d, yyyy"),
          p.bookings?.clients?.full_name ?? "—",
          p.method,
          RWF(p.amount),
        ]);
        const total = (data ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
        totalLine = `Total received: ${RWF(total)}`;
      } else if (type === "clients") {
        const { data } = await supabase.from("clients").select("*")
          .gte("created_at", `${from}T00:00:00`).lte("created_at", `${to}T23:59:59`);
        head = ["Name", "Phone", "Email", "Joined"];
        body = (data ?? []).map((c: any) => [c.full_name, c.phone ?? "", c.email ?? "", format(new Date(c.created_at), "MMM d, yyyy")]);
        totalLine = `Total clients: ${data?.length ?? 0}`;
      } else if (type === "external") {
        const { data } = await supabase.from("external_jobs")
          .select("*, external_clients(full_name), external_workers(full_name)")
          .gte("job_date", from).lte("job_date", to);
        head = ["Date", "Client", "Worker", "Status", "Amount"];
        body = (data ?? []).map((j: any) => [
          format(new Date(j.job_date), "MMM d, yyyy"),
          j.external_clients?.full_name,
          j.external_workers?.full_name ?? "—",
          j.payment_status,
          RWF(j.amount),
        ]);
        const total = (data ?? []).reduce((s: number, j: any) => s + Number(j.amount), 0);
        totalLine = `Total staff revenue: ${RWF(total)}`;
      }

      setPreview({ head, body, totalLine });
    } catch (e: any) {
      toast.error(e.message);
    }
    setLoading(false);
  };

  useEffect(() => { fetchPreview(); /* eslint-disable-next-line */ }, [from, to, type]);

  const exportPdf = () => {
    if (preview.body.length === 0) { toast.error("Nothing to export"); return; }
    setBusy(true);
    try {
      const doc = newPdf(`${type[0].toUpperCase() + type.slice(1)} Report — ${from} to ${to}`, studioName);
      pdfTable(doc, [preview.head], preview.body);
      const finalY = (doc as any).lastAutoTable?.finalY ?? 50;
      doc.setFont("helvetica", "bold");
      doc.text(preview.totalLine, 14, finalY + 10);
      doc.save(`${type}-report-${from}-to-${to}.pdf`);
      toast.success("Report exported");
    } catch (e: any) {
      toast.error(e.message);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2"><FileBarChart className="w-7 h-7 text-primary" /> Reports</h1>
        <p className="text-muted-foreground mt-1">Filter, preview, and export PDF reports (amounts in RWF)</p>
      </div>

      <Card className="surface-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div><Label>From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><Label>To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <div>
            <Label>Report type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="bookings">Bookings</SelectItem>
                <SelectItem value="payments">Payments</SelectItem>
                <SelectItem value="clients">Clients</SelectItem>
                <SelectItem value="external">Staff Work</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button className="w-full" onClick={exportPdf} disabled={busy || loading || preview.body.length === 0}>
              <Download className="w-4 h-4 mr-2" /> {busy ? "Exporting…" : "Export PDF"}
            </Button>
          </div>
        </div>
      </Card>

      <Card className="surface-card p-4">
        <div className="flex items-center justify-between mb-4 px-2">
          <div>
            <div className="font-semibold capitalize">{type} preview</div>
            <div className="text-xs text-muted-foreground">{preview.totalLine || "No data in range"}</div>
          </div>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-muted-foreground tracking-wider border-b border-border">
              <tr>
                {preview.head.map((h, i) => (
                  <th key={i} className={`py-3 px-2 ${i === preview.head.length - 1 ? "text-right" : "text-left"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.body.map((row, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-muted/30">
                  {row.map((cell, j) => (
                    <td key={j} className={`py-3 px-2 ${j === row.length - 1 ? "text-right font-mono" : ""}`}>{cell}</td>
                  ))}
                </tr>
              ))}
              {preview.body.length === 0 && !loading && (
                <tr><td colSpan={preview.head.length || 1} className="py-12 text-center text-muted-foreground">No records found for the selected range.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default Reports;
