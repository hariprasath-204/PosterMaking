import React from "react";

export function PageWipe({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-sheet-wipe flex-1 flex flex-col">
      {children}
    </div>
  );
}
