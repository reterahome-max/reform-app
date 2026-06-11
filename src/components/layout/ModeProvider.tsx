"use client";

import { ModeContext, useModeState } from "@/hooks/useMode";

export function ModeProvider({ children }: { children: React.ReactNode }) {
  const modeState = useModeState();
  return <ModeContext.Provider value={modeState}>{children}</ModeContext.Provider>;
}
