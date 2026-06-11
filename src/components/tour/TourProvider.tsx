"use client";

import { TourContext, useTourState } from "@/hooks/useTour";
import { TourOverlay } from "./TourOverlay";

export function TourProvider({ children }: { children: React.ReactNode }) {
  const state = useTourState();
  return (
    <TourContext.Provider value={state}>
      {children}
      <TourOverlay />
    </TourContext.Provider>
  );
}
