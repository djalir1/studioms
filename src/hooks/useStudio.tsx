import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

type Ctx = {
  studioName: string;
  settingsId: string | null;
  refresh: () => Promise<void>;
};

const StudioContext = createContext<Ctx>({ studioName: "Studio OS", settingsId: null, refresh: async () => {} });

export const StudioProvider = ({ children }: { children: ReactNode }) => {
  const [studioName, setStudioName] = useState("Studio OS");
  const [settingsId, setSettingsId] = useState<string | null>(null);

  const refresh = async () => {
    const { data } = await supabase.from("studio_settings").select("*").order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (data) {
      setStudioName(data.studio_name);
      setSettingsId(data.id);
    }
  };

  useEffect(() => { refresh(); }, []);

  return <StudioContext.Provider value={{ studioName, settingsId, refresh }}>{children}</StudioContext.Provider>;
};

export const useStudio = () => useContext(StudioContext);
