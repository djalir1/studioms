import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, Printer, Download, Phone, Mail, Calendar as CalIcon, Clock, User } from "lucide-react";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  format, isSameMonth, isSameDay, addMonths, subMonths, parseISO
} from "date-fns";
import { newPdf, pdfTable } from "@/lib/pdf";
import { cn } from "@/lib/utils";

const Calendar = () => {
  const [month, setMonth] = useState(new Date());
  const [bookings, setBookings] = useState<any[]>([]);
  const [selected, setSelected] = useState<Date | null>(null);

  useEffect(() => {
    const from = format(startOfWeek(startOfMonth(month)), "yyyy-MM-dd");
    const to = format(endOfWeek(endOfMonth(month)), "yyyy-MM-dd");
    supabase.from("bookings")
      .select("*, clients(full_name, phone, email)")
      .gte("booking_date", from).lte("booking_date", to)
      .order("start_time")
      .then(({ data }) => setBookings(data ?? []));
  }, [month]);

  const days = useMemo(() =>
    eachDayOfInterval({ start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month)) }),
    [month]
  );

  const bookingsFor = (d: Date) => bookings.filter((b) => isSameDay(parseISO(b.booking_date), d));
  const selectedBookings = selected ? bookingsFor(selected) : [];

  const printDialog = () => window.print();

  const downloadPdf = () => {
    if (!selected) return;
    const doc = newPdf(`Bookings — ${format(selected, "PPP")}`);
    pdfTable(doc,
      [["Time", "Client", "Phone", "Email", "Service"]],
      selectedBookings.map((b) => [
        b.start_time?.slice(0, 5),
        b.clients?.full_name ?? "",
        b.clients?.phone ?? "",
        b.clients?.email ?? "",
        b.service_name ?? "",
      ])
    );
    doc.save(`bookings-${format(selected, "yyyy-MM-dd")}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Calendar</h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">All bookings at a glance</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="icon" onClick={() => setMonth(subMonths(month, 1))}><ChevronLeft className="w-4 h-4" /></Button>
          <div className="font-semibold w-32 sm:w-40 text-center text-sm sm:text-base">{format(month, "MMMM yyyy")}</div>
          <Button variant="outline" size="icon" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight className="w-4 h-4" /></Button>
          <Button variant="outline" onClick={() => setMonth(new Date())}>Today</Button>
        </div>
      </div>

      <Card className="surface-card p-4">
        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="text-xs uppercase tracking-wider text-muted-foreground text-center py-2 font-semibold">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((d) => {
            const dayBookings = bookingsFor(d);
            const isCurrentMonth = isSameMonth(d, month);
            const isToday = isSameDay(d, new Date());
            return (
              <button
                key={d.toISOString()}
                onClick={() => setSelected(d)}
                className={cn(
                  "min-h-[96px] p-2 rounded-lg text-left transition-colors border border-transparent",
                  isCurrentMonth ? "bg-muted/30 hover:bg-muted/60" : "bg-transparent text-muted-foreground/50 hover:bg-muted/20",
                  isToday && "border-primary",
                  dayBookings.length > 0 && "ring-1 ring-primary/30"
                )}
              >
                <div className={cn("text-xs font-mono mb-1", isToday && "text-primary font-bold")}>{format(d, "d")}</div>
                <div className="space-y-0.5">
                  {dayBookings.slice(0, 3).map((b) => (
                    <div key={b.id} className="text-[10px] px-1.5 py-0.5 rounded bg-primary/15 text-primary truncate">
                      {b.start_time?.slice(0, 5)} {b.clients?.full_name}
                    </div>
                  ))}
                  {dayBookings.length > 3 && <div className="text-[10px] text-muted-foreground">+{dayBookings.length - 3} more</div>}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalIcon className="w-5 h-5 text-primary" />
              {selected && format(selected, "EEEE, MMMM d, yyyy")}
            </DialogTitle>
          </DialogHeader>
          <div id="print-area" className="space-y-3 max-h-[60vh] overflow-y-auto">
            {selectedBookings.length === 0 && <p className="text-muted-foreground text-center py-8">No bookings on this date.</p>}
            {selectedBookings.map((b) => (
              <div key={b.id} className="surface-card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold"><User className="w-4 h-4 text-primary" /> {b.clients?.full_name}</div>
                  <div className="flex items-center gap-1 text-sm font-mono text-primary"><Clock className="w-3.5 h-3.5" /> {b.start_time?.slice(0, 5)}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                  {b.clients?.phone && <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> {b.clients.phone}</div>}
                  {b.clients?.email && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> {b.clients.email}</div>}
                </div>
                {b.service_name && <div className="text-sm"><span className="text-muted-foreground">Service:</span> {b.service_name}</div>}
                {b.notes && <div className="text-sm text-muted-foreground border-t border-border pt-2">{b.notes}</div>}
              </div>
            ))}
          </div>
          {selectedBookings.length > 0 && (
            <div className="flex gap-2 pt-2 border-t border-border">
              <Button variant="outline" onClick={printDialog}><Printer className="w-4 h-4 mr-2" /> Print</Button>
              <Button onClick={downloadPdf}><Download className="w-4 h-4 mr-2" /> Download PDF</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Calendar;
