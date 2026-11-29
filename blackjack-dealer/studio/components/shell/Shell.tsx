"use client";

// The app frame around every page: the menu on the left (Rail.tsx) and the view filling the rest of the window. It also
// holds the one TooltipProvider, ToastProvider and BankProvider (useBank) that every view shares.
import type { ReactNode } from "react";
import { BankProvider } from "../../lib/bank.ts";
import { ToastProvider } from "../ui/Toast";
import { TooltipProvider } from "../ui/Tooltip";
import { Rail } from "./Rail";

export function Shell({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <ToastProvider>
        <BankProvider>
          {/* The menu takes the width it draws itself in (Rail.tsx: wide rows, or icons in a narrow window); the view takes the rest. */}
          <div className="grid h-dvh overflow-hidden bg-canvas" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
            <Rail />
            <div className="relative min-h-0 min-w-0 overflow-auto">
              {children}
            </div>
          </div>
        </BankProvider>
      </ToastProvider>
    </TooltipProvider>
  );
}
