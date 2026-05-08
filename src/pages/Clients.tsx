import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Phone, Mail, Pencil, Trash2, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const empty = { id: "", full_name: "", phone: "", email: "", notes: "" };

const Clients = () => {
  const [clients, setClients] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...empty });

  const load = async () => {
    const { data } = await supabase.from("clients").select("*").order("full_name");
    setClients(data ?? []);
  };
  useEffect(() => { load(); }, []);

  const startCreate = () => { setForm({ ...empty }); setOpen(true); };
  const startEdit = (c: any) => { setForm({ id: c.id, full_name: c.full_name, phone: c.phone ?? "", email: c.email ?? "", notes: c.notes ?? "" }); setOpen(true); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { full_name: form.full_name, phone: form.phone || null, email: form.email || null, notes: form.notes || null };
    const { error } = form.id
      ? await supabase.from("clients").update(payload).eq("id", form.id)
      : await supabase.from("clients").insert(payload);
    if (error) toast.error(error.message);
    else { toast.success(form.id ? "Client updated" : "Client added"); setOpen(false); load(); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this client? Their bookings may be affected.")) return;
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Client deleted"); load(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Clients</h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">Studio booking clients</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/external"><Button variant="outline"><Briefcase className="w-4 h-4 mr-2" /> Staff Management</Button></Link>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button onClick={startCreate}><Plus className="w-4 h-4 mr-2" /> Add Client</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{form.id ? "Edit Client" : "New Client"}</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-3">
                <div><Label>Full name</Label><Input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
                <Button type="submit" className="w-full">{form.id ? "Save changes" : "Save"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {clients.map((c) => (
          <Card key={c.id} className="surface-card p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-lg">{c.full_name}</div>
              <div className="flex gap-1 -mt-1">
                <Button variant="ghost" size="icon" onClick={() => startEdit(c)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button variant="ghost" size="icon" onClick={() => remove(c.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
              </div>
            </div>
            <div className="space-y-1 mt-3 text-sm text-muted-foreground">
              {c.phone && <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> {c.phone}</div>}
              {c.email && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> {c.email}</div>}
            </div>
            {c.notes && <div className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground">{c.notes}</div>}
          </Card>
        ))}
        {clients.length === 0 && <Card className="surface-card p-12 col-span-full text-center text-muted-foreground">No clients yet.</Card>}
      </div>
    </div>
  );
};

export default Clients;
