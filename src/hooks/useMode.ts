"use client";

import { createContext, useContext, useState } from "react";

export type AppMode = "survey" | "customer" | null;

interface ModeContextValue {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
}

export const ModeContext = createContext<ModeContextValue>({
  mode: null,
  setMode: () => {},
});

export function useModeState(): ModeContextValue {
  const [mode, setMode] = useState<AppMode>(null);
  return { mode, setMode };
}

export function useMode() {
  return useContext(ModeContext);
}
