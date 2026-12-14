"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";

export type ActionResult = { error?: string; message?: string };

type Props = {
  action: (previous: ActionResult, form: FormData) => Promise<ActionResult>;
  children: ReactNode;
  submit: string;
  /** Ask before doing something that cannot be undone. */
  confirm?: string;
  className?: string;
  buttonClass?: string;
};

/** A form that shows the result of its server action. */
export function ActionForm({ action, children, submit, confirm, className = "space-y-4", buttonClass = "btn btn-dark" }: Props) {
  const [result, formAction, busy] = useActionState(action, {});

  // Submitting this way keeps what was typed if the server reports a problem.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirm && !window.confirm(confirm)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form onSubmit={onSubmit} className={className}>
      {children}
      {result.error && <p className="alert" role="alert">{result.error}</p>}
      {result.message && <p className="text-base text-leaf" role="status">{result.message}</p>}
      <button className={buttonClass} disabled={busy}>{busy ? "Saving…" : submit}</button>
    </form>
  );
}
