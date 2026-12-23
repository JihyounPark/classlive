const SIZES = {
  small: 'gap-1 text-2xl sm:text-3xl [&>span]:w-[1.35em] [&>span]:rounded-md',
  large: 'gap-3 text-[clamp(3rem,17vw,8rem)] lg:text-[8.5vw] [&>span]:w-[1.15em] [&>span]:rounded-2xl',
};

/** 방 번호를 점수판처럼 한 자리씩 보여 준다. */
export function RoomCode({ code, size }: { code: string; size: keyof typeof SIZES }) {
  return (
    <span role="img" aria-label={`방 번호 ${code}`} className={`inline-flex font-bold ${SIZES[size]}`}>
      {[...code].map((digit, index) => (
        <span key={index} className="bg-ink py-[0.12em] text-center leading-none text-white tabular-nums">
          {digit}
        </span>
      ))}
    </span>
  );
}
