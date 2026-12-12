'use client';

import { useConfirm } from './Confirm';

/** Wraps a button with the shared confirm dialog: `{(ask) => <button onClick={ask}>…</button>}` asks first, then runs `onConfirm`. */
export function Confirm({ title, message, confirmLabel, onConfirm, children }: {
  title: string; message: string; confirmLabel: string; onConfirm: () => void; children: (ask: () => void) => React.ReactNode;
}) {
  const confirm = useConfirm();
  return <>{children(async () => { if (await confirm({ title, message, confirmLabel, danger: true })) onConfirm(); })}</>;
}
