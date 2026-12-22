import { useEffect, useRef, type ReactNode } from 'react';

/** 다른 것을 누를 수 없는 창. Esc로 닫는다. */
export function Dialog({
  label,
  onClose,
  className = 'max-w-md',
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-3xl bg-surface p-6 text-ink backdrop:bg-ink/60 sm:p-8 ${className}`}
    >
      {children}
    </dialog>
  );
}
