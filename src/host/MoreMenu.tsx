import { useEffect, useRef, useState, type ReactNode } from 'react';

/** 자주 쓰지 않는 일을 담는 "⋯" 메뉴. 고르거나 다른 곳을 누르면 닫힌다. */
export function MoreMenu({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    addEventListener('pointerdown', outside);
    addEventListener('keydown', escape);
    return () => {
      removeEventListener('pointerdown', outside);
      removeEventListener('keydown', escape);
    };
  }, [open]);
  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="grid size-12 place-items-center rounded-xl text-2xl font-bold hover:bg-accent-wash"
      >
        ⋯
      </button>
      {open && (
        <div
          role="group"
          aria-label={label}
          onClick={() => setOpen(false)}
          className="absolute top-full right-0 z-20 grid min-w-48 rounded-xl border border-line bg-surface p-1.5 shadow-lg [&>button]:min-h-12 [&>button]:rounded-lg [&>button]:px-4 [&>button]:text-left [&>button]:text-lg [&>button]:font-semibold [&>button]:whitespace-nowrap [&>button:hover]:bg-accent-wash"
        >
          {children}
        </div>
      )}
    </div>
  );
}
