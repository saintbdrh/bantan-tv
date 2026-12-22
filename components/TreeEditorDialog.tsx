'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function TreeEditorDialog({ open, onDismiss, children, label = "Гацуурын чимэглэл", variant = 'default' }: {
  open: boolean;
  onDismiss: () => void;
  children: ReactNode;
  label?: string;
  variant?: 'default'|'decoration';
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return <dialog ref={dialog} className={`tree-editor-dialog tree-editor-dialog--${variant}`} aria-label={label}
    onCancel={event => { event.preventDefault(); onDismiss(); }}
    onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}>
    <button className="tree-dialog-close" type="button" onClick={onDismiss} aria-label="Хаах">×</button>
    {children}
  </dialog>;
}
