import type { Entry } from '../data';
import { RoomCode } from '../ui/RoomCode';
import { JoinQr } from './JoinQr';
import { t } from '../i18n';

export const joinAddress = () => `${location.host}${location.pathname}`.replace(/\/$/, '');

/** 강의실 화면에 크게 띄우는 입장 안내. 입장을 마감하면 QR과 번호를 내린다. */
export function JoinGuide({ code, entry, joined }: { code: string; entry: Entry; joined: number | null }) {
  const count = joined !== null && (
    <p className="text-[clamp(1.375rem,2vw,2.25rem)] font-bold text-open tabular-nums">{t('들어온 학생 {1}명', joined)}</p>
  );
  if (entry !== 'open') {
    return (
      <div className="my-auto grid justify-items-center gap-6 text-center">
        <h1 className="text-[clamp(2.25rem,5vw,5rem)] font-bold">
          {entry === 'ended' ? t('끝난 퀴즈입니다') : t('입장이 마감되었습니다')}
        </h1>
        {entry !== 'ended' && count}
      </div>
    );
  }
  return (
    <div className="my-auto grid grid-cols-1 items-center gap-10 py-4 lg:grid-cols-2 lg:gap-16">
      <JoinQr code={code} className="w-full max-w-[min(100%,72dvh)] justify-self-center" />
      <section className="flex min-w-0 flex-col items-center gap-4 text-center">
        <h1 className="text-[clamp(1.75rem,2.6vw,3rem)] leading-snug font-bold">{t('카메라로 QR을 찍거나')}<br />{t('접속해 방 번호를 입력하세요')}</h1>
        <p className="text-[clamp(1.375rem,2vw,2.25rem)] font-semibold break-all text-accent-deep">
          {joinAddress()}
        </p>
        <RoomCode code={code} size="large" />
        {count}
      </section>
    </div>
  );
}
