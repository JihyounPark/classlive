import type { ReactNode } from 'react';

/** 화면 가운데에 상태 한 가지를 알리는 화면 */
export function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-bold text-balance">{title}</h1>
      {children}
    </main>
  );
}
