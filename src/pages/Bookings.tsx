import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { RWF } from "@/lib/format";

const statusColors: Record<string, string> = {
  confirmed: "bg-success/15 text-success border-success/30",
  pending: "bg-warning/15 text-warning border-warning/30",
  completed: "bg-primary/15 text-primary border-primary/30",
  cancelled: "bg-destructive/15 text-destructive border-destructive/30",
};

const empty = {
  id: "" as string,
  client_id: "", service_name: "", booking_date: format(new Date(), "yyyy-MM-dd"),
  start_time: "10:00", amount: "", status: "confirmed", payment_status: "unpaid", notes: "",
};

const Bookings = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ ...empty });

  const load = async () => {
    const { data } = await supabase.from("bookings")
      .select("*, clients(full_name, phone, email)")
      .order("booking_date", { ascending: false }).order("start_time");
    setBookings(data ?? []);
  };

  useEffect(() => {
    load();
    supabase.from("clients").select("id, full_name").order("full_name").then(({ data }) => setClients(data ?? []));
  }, []);

  const startCreate = () => { setForm({ ...empty }); setOpen(true); };
  const startEdit = (b: any) => {
    setForm({
      id: b.id, client_id: b.client_id, service_name: b.service_name ?? "",
      booking_date: b.booking_date, start_time: b.start_time?.slice(0, 5) ?? "10:00",
      amount: String(b.amount ?? ""), status: b.status, payment_status: b.payment_status, notes: b.notes ?? "",
    });
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = {
      client_id: form.client_id,
      service_name: form.service_name || null,
      booking_date: form.booking_date,
      start_time: form.start_time,
      amount: form.amount ? Number(form.amount) : 0,
      status: form.status,
      payment_status: form.payment_status,
      notes: form.notes || null,
    };
    const { error } = form.id
      ? await supabase.from("bookings").update(payload).eq("id", form.id)
      : await supabase.from("bookings").insert(payload);
    if (error) toast.error(error.message);
    else { toast.success(form.id ? "Booking updated" : "Booking created"); setOpen(false); load(); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this booking?")) return;
    const { error } = await supabase.from("bookings").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Booking deleted"); load(); }
  };

  const filtered = bookings.filter((b) =>
    !search || b.clients?.full_name?.toLowerCase().includes(search.toLowerCase())
    || b.service_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Bookings</h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">Manage all studio bookings</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}><Plus className="w-4 h-4 mr-2" /> New Booking</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>{form.id ? "Edit Booking" : "New Manual Booking"}</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div>
                <Label>Client</Label>
                <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })} required>
                  <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                  <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Service</Label>
                <Input placeholder="e.g. Wedding photoshoot" value={form.service_name} onChange={(e) => setForm({ ...form, service_name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Date</Label><Input type="date" required value={form.booking_date} onChange={(e) => setForm({ ...form, booking_date: e.target.value })} /></div>
                <div><Label>Time</Label><Input type="time" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Amount (RWF)</Label><Input type="number" step="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
                <div>
                  <Label>Payment</Label>
                  <Select value={form.payment_status} onValueChange={(v) => setForm({ ...form, payment_status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unpaid">Unpaid</SelectItem>
                      <SelectItem value="partial">Partial</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <Button type="submit" className="w-full">{form.id ? "Update Booking" : "Create Booking"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="surface-card p-4">
        <div className="relative mb-4">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by client or service…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="text-left py-3 px-2">Date</th>
                <th className="text-left py-3 px-2">Time</th>
                <th className="text-left py-3 px-2">Client</th>
                <th className="text-left py-3 px-2">Service</th>
                <th className="text-right py-3 px-2">Amount</th>
                <th className="text-left py-3 px-2">Status</th>
                <th className="text-left py-3 px-2">Payment</th>
                <th className="text-right py-3 px-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.id} className="border-b border-border/50 hover:bg-muted/30">
                  <td className="py-3 px-2 font-mono text-xs">{format(new Date(b.booking_date), "MMM d, yyyy")}</td>
                  <td className="py-3 px-2 font-mono text-xs">{b.start_time?.slice(0, 5)}</td>
                  <td className="py-3 px-2 font-medium">{b.clients?.full_name}</td>
                  <td className="py-3 px-2 text-muted-foreground">{b.service_name ?? "—"}</td>
                  <td className="py-3 px-2 text-right font-mono">{RWF(b.amount)}</td>
                  <td className="py-3 px-2"><Badge variant="outline" className={statusColors[b.status]}>{b.status}</Badge></td>
                  <td className="py-3 px-2"><Badge variant="outline" className={statusColors[b.payment_status === "paid" ? "confirmed" : b.payment_status === "unpaid" ? "cancelled" : "pending"]}>{b.payment_status}</Badge></td>
                  <td className="py-3 px-2 text-right">
                    <Button variant="ghost" size="icon" onClick={() => startEdit(b)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => remove(b.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={8} className="py-12 text-center text-muted-foreground">No bookings yet. Click "New Booking" to add one.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default Bookings;
