'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui';

export interface ConfirmOptions {
  title: string;
  /** What will happen, in plain words: the consequence is the point of asking. */
  message: string;
  confirmLabel?: string;
  /** A destructive or hard-to-undo action gets the danger button, and cancel is the default focus. */
  danger?: boolean;
}

type Ask = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<Ask | null>(null);

/** `const confirm = useConfirm(); if (!(await confirm({ title, message }))) return;` Replaces window.confirm. */
export function useConfirm(): Ask {
  const ask = useContext(ConfirmContext);
  if (!ask) throw new Error('useConfirm needs a ConfirmProvider above it');
  return ask;
}

/** One modal dialog for the whole app, built on <dialog> so focus is trapped and Escape cancels. */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const settle = useRef<((answer: boolean) => void) | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const ask = useCallback<Ask>((next) => new Promise<boolean>((resolve) => {
    // A second question while one is open cancels the first, so no caller is left waiting.
    settle.current?.(false);
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    settle.current = resolve;
    setOptions(next);
  }), []);

  useEffect(() => {
    if (options && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [options]);

  const close = (answer: boolean) => {
    settle.current?.(answer);
    settle.current = null;
    dialog.current?.close();
    setOptions(null);
    opener.current?.focus();
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <dialog ref={dialog} onCancel={(e) => { e.preventDefault(); close(false); }} aria-labelledby="confirm-title" aria-describedby="confirm-message"
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-line bg-panel p-0 text-fg shadow-xl backdrop:bg-black/50">
        {options ? (
          <div className="space-y-4 p-5">
            <div>
              <h2 id="confirm-title" className="text-base font-semibold">{options.title}</h2>
              <p id="confirm-message" className="mt-1.5 text-sm text-muted">{options.message}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" autoFocus onClick={() => close(false)} className={buttonClass()}>Cancel</button>
              <button type="button" onClick={() => close(true)} className={buttonClass(options.danger ? 'danger' : 'primary')}>{options.confirmLabel ?? 'Confirm'}</button>
            </div>
          </div>
        ) : null}
      </dialog>
    </ConfirmContext.Provider>
  );
}
