'use client';

import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** A modal panel over the city. The browser handles focus and Escape. */
export function Sheet({ title, onClose, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape already closes a modal dialog
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className="m-auto max-h-[92svh] w-[min(80rem,calc(100vw-1rem))] max-w-none overflow-y-auto border-2 border-edge-strong bg-surface-base p-0 text-content-primary shadow-hard-lg backdrop:bg-black/70"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-edge-strong bg-surface-base px-4 py-3 sm:px-6">
        <h2 className="font-display text-xl font-black">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-11 place-items-center border-2 border-edge-strong hover:bg-content-primary hover:text-surface-base focus-visible:outline-2 focus-visible:outline-accent-primary"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </dialog>
  );
}
