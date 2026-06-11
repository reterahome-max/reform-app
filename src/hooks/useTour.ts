"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";

const DONE_KEY  = "reform_tour_done_v1";
const STEP_KEY  = "reform_tour_step_v1";
export const TOTAL_STEPS = 4;

export interface TourContextValue {
  isActive: boolean;
  step: number;
  advance: () => void;
  skip: () => void;
  startTour: () => void;
}

export const TourContext = createContext<TourContextValue>({
  isActive: false, step: 0,
  advance: () => {}, skip: () => {}, startTour: () => {},
});

export function useTourState(): TourContextValue {
  const [isActive, setIsActive] = useState(false);
  const [step,     setStep]     = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const done = localStorage.getItem(DONE_KEY);
    if (!done) {
      const saved = parseInt(localStorage.getItem(STEP_KEY) ?? "0", 10);
      setStep(isNaN(saved) ? 0 : saved);
      setIsActive(true);
    }
  }, []);

  const complete = useCallback(() => {
    localStorage.setItem(DONE_KEY, "1");
    localStorage.removeItem(STEP_KEY);
    setIsActive(false);
  }, []);

  const advance = useCallback(() => {
    setStep((prev) => {
      const next = prev + 1;
      if (next >= TOTAL_STEPS) { complete(); return prev; }
      localStorage.setItem(STEP_KEY, String(next));
      return next;
    });
  }, [complete]);

  const skip = useCallback(() => complete(), [complete]);

  const startTour = useCallback(() => {
    localStorage.removeItem(DONE_KEY);
    localStorage.setItem(STEP_KEY, "0");
    setStep(0);
    setIsActive(true);
  }, []);

  return { isActive, step, advance, skip, startTour };
}

export function useTour() {
  return useContext(TourContext);
}
