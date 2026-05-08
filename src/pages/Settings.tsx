import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { useStudio } from "@/hooks/useStudio";

const Settings = () => {
  const { studioName, settingsId, refresh } = useStudio();
  const [name, setName] = useState("");

  useEffect(() => { setName(studioName); }, [studioName]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Studio name required");
    let error;
    if (settingsId) {
      ({ error } = await supabase.from("studio_settings").update({ studio_name: name, updated_at: new Date().toISOString() }).eq("id", settingsId));
    } else {
      ({ error } = await supabase.from("studio_settings").insert({ studio_name: name }));
    }
    if (error) toast.error(error.message);
    else { toast.success("Studio name updated"); refresh(); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2"><SettingsIcon className="w-7 h-7 text-primary" /> Settings</h1>
        <p className="text-muted-foreground mt-1">Customize your studio identity</p>
      </div>

      <Card className="surface-card p-6 max-w-xl">
        <form onSubmit={save} className="space-y-4">
          <div>
            <Label>Studio Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aurora Studio" />
            <p className="text-xs text-muted-foreground mt-1">Displayed across the dashboard, sidebar, and reports.</p>
          </div>
          <Button type="submit">Save changes</Button>
        </form>
      </Card>
    </div>
  );
};

export default Settings;
