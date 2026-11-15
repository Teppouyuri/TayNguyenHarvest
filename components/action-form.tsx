'use client';
import { useActionState } from 'react';
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (previous: string, data: FormData) => Promise<string>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, submit, pending] = useActionState(action, '');
  return (
    <form action={submit} className={className}>
      <fieldset
        disabled={pending}
        style={{ border: 0, padding: 0, margin: 0, display: 'contents' }}
      >
        {children}
      </fieldset>
      {state && (
        <p role="status" className="help">
          {state}
        </p>
      )}
    </form>
  );
}
