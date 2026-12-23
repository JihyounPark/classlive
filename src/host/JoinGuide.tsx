import type { ReactNode } from 'react';
import { RoomCode } from '../ui/RoomCode';
import { JoinQr } from './JoinQr';

/** QR과 방 번호로 들어오는 방법. 버튼이 있으면 휴대폰에서는 버튼이 QR보다 먼저 보인다. */
export function JoinGuide({ code, children }: { code: string; children?: ReactNode }) {
  const address = `${location.host}${location.pathname}`.replace(/\/$/, '');
  return (
    <div className="my-auto grid grid-cols-1 items-center gap-10 py-4 lg:grid-cols-2 lg:gap-16">
      <JoinQr code={code} className={`w-full max-w-[min(100%,68dvh)] justify-self-center ${children ? 'max-lg:order-last' : ''}`} />
      <section className="flex min-w-0 flex-col items-center gap-3 text-center">
        <h1 className="text-[clamp(1.75rem,2.6vw,3rem)] leading-snug font-bold">
          카메라로 QR을 찍거나
          <br />
          접속해 방 번호를 입력하세요
        </h1>
        <p className="text-[clamp(1.375rem,2vw,2.25rem)] font-semibold break-all text-accent-deep">
          {address}
        </p>
        <RoomCode code={code} size="large" />
        {children}
      </section>
    </div>
  );
}
