import { t } from '../i18n';

const SIZES = {
  mini: 'gap-[0.1em] text-xl [&>span]:w-[1.2em] [&>span]:rounded-md',
  small: 'gap-[0.1em] text-xl sm:text-2xl [&>span]:w-[1.25em] [&>span]:rounded-md',
  medium: 'gap-[0.12em] text-[clamp(1.1rem,5vw,1.9rem)] lg:text-[2.6vw] [&>span]:w-[1.2em] [&>span]:rounded-lg',
  large: 'gap-[0.12em] text-[clamp(2.25rem,12vw,6rem)] lg:text-[6vw] [&>span]:w-[1.15em] [&>span]:rounded-xl',
};

/** 방 번호를 점수판처럼 한 자리씩 보여 준다. */
export function RoomCode({ code, size }: { code: string; size: keyof typeof SIZES }) {
  return (
    <span role="img" aria-label={t('방 번호 {1}', code)} className={`inline-flex font-bold ${SIZES[size]}`}>
      {[...code].map((digit, index) => (
        <span key={index} className="bg-ink py-[0.12em] text-center leading-none text-white tabular-nums">
          {digit}
        </span>
      ))}
    </span>
  );
}
