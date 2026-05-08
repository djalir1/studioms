import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";
import { RWF } from "@/lib/format";

const empty = { id: "", booking_id: "", amount: "", method: "cash" };

const Payments = () => {
  const [payments, setPayments] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...empty });

  const load = async () => {
    const { data } = await supabase.from("payments")
      .select("*, bookings(booking_date, clients(full_name))")
      .order("paid_at", { ascending: false });
    setPayments(data ?? []);
  };
  useEffect(() => {
    load();
    supabase.from("bookings").select("id, booking_date, amount, clients(full_name)").order("booking_date", { ascending: false }).then(({ data }) => setBookings(data ?? []));
  }, []);

  const startCreate = () => { setForm({ ...empty }); setOpen(true); };
  const startEdit = (p: any) => { setForm({ id: p.id, booking_id: p.booking_id ?? "", amount: String(p.amount), method: p.method }); setOpen(true); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = {
      booking_id: form.booking_id || null,
      amount: Number(form.amount),
      method: form.method,
    };
    const { error } = form.id
      ? await supabase.from("payments").update(payload).eq("id", form.id)
      : await supabase.from("payments").insert(payload);
    if (!error && !form.id && form.booking_id) {
      await supabase.from("bookings").update({ payment_status: "paid" }).eq("id", form.booking_id);
    }
    if (error) toast.error(error.message);
    else { toast.success(form.id ? "Payment updated" : "Payment recorded"); setOpen(false); load(); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this payment?")) return;
    const { error } = await supabase.from("payments").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Payment deleted"); load(); }
  };

  const total = payments.reduce((s, p) => s + Number(p.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Payments</h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">Total received: <span className="font-mono text-primary font-bold">{RWF(total)}</span></p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button onClick={startCreate}><Plus className="w-4 h-4 mr-2" /> Record Payment</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{form.id ? "Edit Payment" : "New Payment"}</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div>
                <Label>Booking (optional)</Label>
                <Select value={form.booking_id} onValueChange={(v) => {
                  const b = bookings.find((x) => x.id === v);
                  setForm({ ...form, booking_id: v, amount: b?.amount?.toString() ?? form.amount });
                }}>
                  <SelectTrigger><SelectValue placeholder="Link to booking" /></SelectTrigger>
                  <SelectContent>{bookings.map((b) => <SelectItem key={b.id} value={b.id}>{format(new Date(b.booking_date), "MMM d")} — {b.clients?.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Amount (RWF)</Label><Input type="number" step="1" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
              <div>
                <Label>Method</Label>
                <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="transfer">Transfer</SelectItem>
                    <SelectItem value="mobile">Mobile</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full">{form.id ? "Save changes" : "Save"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="surface-card p-4">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase text-muted-foreground tracking-wider border-b border-border">
            <tr>
              <th className="text-left py-3 px-2">Date</th>
              <th className="text-left py-3 px-2">Client</th>
              <th className="text-left py-3 px-2">Method</th>
              <th className="text-right py-3 px-2">Amount</th>
              <th className="text-right py-3 px-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-b border-border/50 hover:bg-muted/30">
                <td className="py-3 px-2 font-mono text-xs">{format(new Date(p.paid_at), "MMM d, yyyy")}</td>
                <td className="py-3 px-2">{p.bookings?.clients?.full_name ?? "—"}</td>
                <td className="py-3 px-2"><Badge variant="outline">{p.method}</Badge></td>
                <td className="py-3 px-2 text-right font-mono font-semibold text-success">+{RWF(p.amount)}</td>
                <td className="py-3 px-2 text-right">
                  <Button variant="ghost" size="icon" onClick={() => startEdit(p)}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => remove(p.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                </td>
              </tr>
            ))}
            {payments.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-muted-foreground">No payments recorded.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

export default Payments;
