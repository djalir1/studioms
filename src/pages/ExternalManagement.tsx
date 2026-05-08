import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Briefcase, Pencil, Trash2, Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { RWF } from "@/lib/format";

type Field = { name: string; type?: string; label: string };

const ExternalManagement = () => {
  const [externalClients, setExternalClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [stats, setStats] = useState({ revenue: 0, jobs: 0, clients: 0 });

  const load = async () => {
    const [c, s, w, j] = await Promise.all([
      supabase.from("external_clients").select("*").order("created_at", { ascending: false }),
      supabase.from("external_services").select("*").order("name"),
      supabase.from("external_workers").select("*").order("full_name"),
      supabase.from("external_jobs").select("*, external_clients(full_name), external_workers(full_name)").order("job_date", { ascending: false }),
    ]);
    setExternalClients(c.data ?? []); 
    setServices(s.data ?? []); 
    setWorkers(w.data ?? []); 
    setJobs(j.data ?? []);
    
    const jobsRevenue = (j.data ?? []).reduce((sum, x: any) => sum + Number(x.amount), 0);
    setStats({
      revenue: jobsRevenue,
      jobs: j.data?.length ?? 0,
      clients: c.data?.length ?? 0,
    });
  };

  useEffect(() => { load(); }, []);

  const removeRow = async (table: string, id: string) => {
    if (!confirm("Delete this record?")) return;
    const { error } = await supabase.from(table as any).delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted"); load(); }
  };

  const CrudDialog = ({ table, label, fields, record, trigger, onDone }: { table: string; label: string; fields: Field[]; record?: any; trigger: React.ReactNode; onDone: () => void }) => {
    const [open, setOpen] = useState(false);
    const [data, setData] = useState<Record<string, any>>(() => record ?? {});
    useEffect(() => { if (open) setData(record ?? {}); }, [open, record]);
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>{record?.id ? `Edit ${label}` : `New ${label}`}</DialogTitle></DialogHeader>
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault();
            const payload: any = {};
            fields.forEach((f) => { payload[f.name] = data[f.name] === "" ? null : (f.type === "number" ? Number(data[f.name] ?? 0) : data[f.name] ?? null); });
            const { error } = record?.id
              ? await supabase.from(table as any).update(payload).eq("id", record.id)
              : await supabase.from(table as any).insert(payload);
            if (error) toast.error(error.message);
            else { toast.success("Saved"); setOpen(false); onDone(); }
          }}>
            {fields.map((f) => (
              <div key={f.name}>
                <Label>{f.label}</Label>
                <Input type={f.type ?? "text"} required={f.name === "full_name" || f.name === "name"}
                  value={data[f.name] ?? ""}
                  onChange={(e) => setData({ ...data, [f.name]: e.target.value })} />
              </div>
            ))}
            <Button type="submit" className="w-full">Save</Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  };

  const NewJob = ({ record, trigger }: { record?: any; trigger: React.ReactNode }) => {
    const [open, setOpen] = useState(false);
    const [isCustomService, setIsCustomService] = useState(false);
    
    const init = { 
      external_client_id: "", 
      service_name: "", 
      worker_id: "", 
      job_date: format(new Date(), "yyyy-MM-dd"), 
      amount: "", 
      payment_status: "unpaid", 
      notes: "" 
    };
    
    const [form, setForm] = useState<any>(record ?? init);
    
    useEffect(() => { 
      if (open) {
        setForm(record ?? init);
        setIsCustomService(!services.some(s => s.name === record?.service_name) && record?.service_name);
      }
    }, [open, record, services]);

    const handleServiceSelect = (val: string) => {
      if (val === "custom") {
        setIsCustomService(true);
        setForm({ ...form, service_name: "" });
      } else {
        const selectedService = services.find(s => s.name === val);
        setIsCustomService(false);
        setForm({ 
          ...form, 
          service_name: val, 
          amount: selectedService?.default_price?.toString() ?? form.amount 
        });
      }
    };

    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>{record?.id ? "Edit Job" : "New Job"}</DialogTitle></DialogHeader>
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault();
            const payload = {
              external_client_id: form.external_client_id,
              service_name: form.service_name,
              worker_id: form.worker_id || null,
              job_date: form.job_date,
              amount: Number(form.amount || 0),
              payment_status: form.payment_status,
              notes: form.notes || null,
            };
            const { data: saved, error } = record?.id
              ? await supabase.from("external_jobs").update(payload).eq("id", record.id).select().single()
              : await supabase.from("external_jobs").insert(payload).select().single();
            
            if (error) { toast.error(error.message); return; }
            
            if (!record?.id && saved && payload.payment_status === "paid" && payload.amount > 0) {
              await supabase.from("external_payments").insert({
                external_job_id: saved.id,
                amount: payload.amount,
                method: "cash",
              });
            }
            toast.success("Saved"); setOpen(false); load();
          }}>
            <div>
              <Label>External Client</Label>
              <Select value={form.external_client_id} onValueChange={(v) => setForm({ ...form, external_client_id: v })} required>
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>
                  {externalClients.map((c) => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Service</Label>
              {!isCustomService ? (
                <Select value={form.service_name} onValueChange={handleServiceSelect}>
                  <SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s.id} value={s.name}>{s.name} ({RWF(s.default_price)})</SelectItem>
                    ))}
                    <SelectItem value="custom" className="text-primary font-bold">+ Custom Service</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <div className="flex gap-2">
                  <Input 
                    placeholder="Enter custom service name" 
                    value={form.service_name} 
                    onChange={(e) => setForm({ ...form, service_name: e.target.value })}
                    required
                  />
                  <Button type="button" variant="outline" onClick={() => setIsCustomService(false)}>Cancel</Button>
                </div>
              )}
            </div>

            <div>
              <Label>Worker</Label>
              <Select value={form.worker_id ?? ""} onValueChange={(v) => setForm({ ...form, worker_id: v })}>
                <SelectTrigger><SelectValue placeholder="Assign worker" /></SelectTrigger>
                <SelectContent>{workers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><Label>Date</Label><Input type="date" required value={form.job_date} onChange={(e) => setForm({ ...form, job_date: e.target.value })} /></div>
              <div>
                <Label>Amount (RWF)</Label>
                <Input 
                  type="number" 
                  value={form.amount} 
                  onChange={(e) => setForm({ ...form, amount: e.target.value })} 
                />
              </div>
            </div>

            <div>
              <Label>Payment Status</Label>
              <Select value={form.payment_status} onValueChange={(v) => setForm({ ...form, payment_status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full">Save Job</Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  };

  const clientFields: Field[] = [{ name: "full_name", label: "Name" }, { name: "phone", label: "Phone" }, { name: "email", label: "Email" }, { name: "event_type", label: "Event type" }, { name: "notes", label: "Notes" }];
  const serviceFields: Field[] = [{ name: "name", label: "Service name" }, { name: "default_price", type: "number", label: "Default price (RWF)" }];
  const workerFields: Field[] = [{ name: "full_name", label: "Full name" }, { name: "role", label: "Role" }, { name: "phone", label: "Phone" }];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2"><Briefcase className="w-6 h-6 sm:w-7 sm:h-7 text-primary" /> Staff Management</h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">Jobs for external staff and non-studio work</p>
        </div>
        <NewJob trigger={<Button><Plus className="w-4 h-4 mr-2" /> New Job</Button>} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="surface-card p-5"><div className="text-xs uppercase text-muted-foreground">Total Revenue</div><div className="text-2xl font-bold mt-2">{RWF(stats.revenue)}</div></Card>
        <Card className="surface-card p-5"><div className="text-xs uppercase text-muted-foreground">Active Jobs</div><div className="text-2xl font-bold mt-2">{stats.jobs}</div></Card>
        <Card className="surface-card p-5"><div className="text-xs uppercase text-muted-foreground">Clients</div><div className="text-2xl font-bold mt-2">{stats.clients}</div></Card>
      </div>

      <Tabs defaultValue="jobs">
        <TabsList>
          <TabsTrigger value="jobs">Jobs</TabsTrigger>
          <TabsTrigger value="clients">Clients</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="workers">Workers</TabsTrigger>
        </TabsList>

        <TabsContent value="jobs">
          <Card className="surface-card p-4">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground border-b">
                <tr><th className="text-left py-3 px-2">Date</th><th className="text-left py-3 px-2">Client</th><th className="text-left py-3 px-2">Service</th><th className="text-left py-3 px-2">Worker</th><th className="text-right py-3 px-2">Amount</th><th className="text-right py-3 px-2">Actions</th></tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id} className="border-b hover:bg-muted/30">
                    <td className="py-3 px-2">{format(new Date(j.job_date), "MMM d")}</td>
                    <td className="py-3 px-2 font-medium">{j.external_clients?.full_name}</td>
                    <td className="py-3 px-2">{j.service_name ?? "—"}</td>
                    <td className="py-3 px-2">{j.external_workers?.full_name ?? "—"}</td>
                    <td className="py-3 px-2 text-right font-mono">{RWF(j.amount)}</td>
                    <td className="py-3 px-2 text-right">
                      <NewJob record={j} trigger={<Button variant="ghost" size="icon"><Pencil className="w-3.5 h-3.5" /></Button>} />
                      <Button variant="ghost" size="icon" onClick={() => removeRow("external_jobs", j.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </TabsContent>

        <TabsContent value="clients">
          <Card className="surface-card p-4">
            <div className="flex justify-end mb-3">
              <CrudDialog table="external_clients" label="Client" fields={clientFields} onDone={load} trigger={<Button size="sm"><Plus className="w-4 h-4 mr-1" /> Add Client</Button>} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {externalClients.map((c) => (
                <div key={c.id} className="p-3 rounded-lg bg-muted/30 flex justify-between items-center border">
                  <div><div className="font-medium">{c.full_name}</div><div className="text-xs text-muted-foreground">{c.phone || c.email}</div></div>
                  <div className="flex">
                    <CrudDialog table="external_clients" label="Client" fields={clientFields} record={c} onDone={load} trigger={<Button variant="ghost" size="icon"><Pencil className="w-3.5 h-3.5" /></Button>} />
                    <Button variant="ghost" size="icon" onClick={() => removeRow("external_clients", c.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="services">
          <Card className="surface-card p-4">
            <div className="flex justify-end mb-3">
              <CrudDialog table="external_services" label="Service" fields={serviceFields} onDone={load} trigger={<Button size="sm"><Plus className="w-4 h-4 mr-1" /> Add Service</Button>} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {services.map((s) => (
                <div key={s.id} className="p-3 rounded-lg bg-muted/30 flex justify-between items-center border">
                  <div><div>{s.name}</div><div className="text-sm text-primary font-mono">{RWF(s.default_price)}</div></div>
                  <div className="flex">
                    <CrudDialog table="external_services" label="Service" fields={serviceFields} record={s} onDone={load} trigger={<Button variant="ghost" size="icon"><Pencil className="w-3.5 h-3.5" /></Button>} />
                    <Button variant="ghost" size="icon" onClick={() => removeRow("external_services", s.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="workers">
          <Card className="surface-card p-4">
            <div className="flex justify-end mb-3">
              <CrudDialog table="external_workers" label="Worker" fields={workerFields} onDone={load} trigger={<Button size="sm"><Plus className="w-4 h-4 mr-1" /> Add Worker</Button>} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {workers.map((w) => (
                <div key={w.id} className="p-3 rounded-lg bg-muted/30 flex justify-between items-center border">
                  <div><div className="font-medium">{w.full_name}</div><div className="text-xs text-muted-foreground">{w.role}</div></div>
                  <div className="flex">
                    <CrudDialog table="external_workers" label="Worker" fields={workerFields} record={w} onDone={load} trigger={<Button variant="ghost" size="icon"><Pencil className="w-3.5 h-3.5" /></Button>} />
                    <Button variant="ghost" size="icon" onClick={() => removeRow("external_workers", w.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ExternalManagement;