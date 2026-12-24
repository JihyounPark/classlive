import type { ReactNode } from 'react';
import { AppName } from './AppName';

/** 화면 가운데에 상태 한 가지를 알리는 화면 */
export function Message({
  title,
  aside,
  children,
}: {
  title: string;
  /** 앱 이름 맞은편에 놓을 것 */
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-6">
      <div className="flex min-h-12 items-center justify-between gap-4">
        <AppName />
        {aside}
      </div>
      <div className="my-auto flex flex-col items-center gap-4 py-6 text-center">
        <h1 className="text-2xl font-bold text-balance">{title}</h1>
        {children}
      </div>
    </main>
  );
}
