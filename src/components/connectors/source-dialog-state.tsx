"use client";

import { useState } from "react";

// Shared by the File / Google Sheets / Database dialogs so they can open on their
// own (with a trigger button) or be opened from the "Add data" source picker.
export type SourceDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Shown inside the dialog when it was opened from the source picker.
  onBack?: () => void;
  // null hides the dialog's own trigger button (the picker opens it instead).
  trigger?: React.ReactElement | null;
};

export function useDialogOpen({ open, onOpenChange }: SourceDialogProps) {
  const [inner, setInner] = useState(false);
  const value = open ?? inner;
  const setValue = (next: boolean) => {
    if (open === undefined) setInner(next);
    onOpenChange?.(next);
  };
  return [value, setValue] as const;
}
