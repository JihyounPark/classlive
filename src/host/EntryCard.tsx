import { QRCodeCanvas } from 'qrcode.react';
import { useRef } from 'react';
import { backend, type Room } from '../data';
import { useJoined } from '../data/hooks';
import { RoomCode } from '../ui/RoomCode';
import { CARD, PRIMARY, SECONDARY } from './buttons';
import { joinUrl } from './join-url';
import { joinAddress } from './JoinGuide';
import { JoinQr } from './JoinQr';
import { saveQrImage } from './save-qr';
import { Step } from './Step';
import { useAction } from './useAction';
import { t } from '../i18n';

const BUTTON = 'min-h-12! px-1! text-base! short:min-h-11!';

/** 학생이 들어오는 방법과 들어온 인원. 연습 중에는 실제 방의 입장을 바꾸지 않는다. */
export function EntryCard({ room, practice }: { room: Room; practice: boolean }) {
  const { code, entry } = room;
  const joined = useJoined(code);
  const { busy, error, run } = useAction();
  const canvas = useRef<HTMLCanvasElement>(null);
  const open = entry === 'open';
  return (
    <section aria-label={t('학생 입장')} className={`${CARD} shrink-0 lg:p-4 short:py-3`}>
      <div className="flex items-center justify-between gap-3">
        <Step number={1}>{t('학생 입장')}</Step>
        <p className="text-base font-semibold tabular-nums">
          <strong data-testid="joined-count" className="text-3xl text-open">
            {joined ?? '-'}
          </strong>{t('명')}</p>
      </div>
      <div className="mt-2 flex items-center gap-3 max-lg:flex-col max-lg:gap-4">
        <JoinQr code={code} className="w-28 shrink-0 short:w-24 max-lg:w-[min(16rem,60vw)]" />
        <div className="grid min-w-0 justify-items-start gap-1.5 max-lg:justify-items-center">
          <p className="text-sm leading-tight font-semibold break-all text-accent-deep max-lg:text-lg">{joinAddress()}</p>
          <RoomCode code={code} size="mini" />
          <p className={`text-base font-bold ${open ? 'text-open' : 'text-danger'}`}>
            {open ? t('입장 받는 중') : t('입장 마감됨')}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 short:mt-2 gap-2">
        <button
          type="button"
          className={`${SECONDARY} ${BUTTON}`}
          disabled={busy}
          onClick={() =>
            void run(
              () => saveQrImage(canvas.current!, { address: joinAddress(), code }),
              () => t('QR 이미지를 저장하지 못했습니다. 다시 눌러 주세요.'),
            )
          }
        >{t('QR 이미지 저장')}</button>
        <button
          type="button"
          className={`${open ? SECONDARY : PRIMARY} ${BUTTON}`}
          disabled={busy || practice}
          onClick={() => void run(() => backend.setEntry(code, open ? 'locked' : 'open'))}
        >
          {open ? t('입장 마감') : t('입장 다시 허용')}
        </button>
      </div>
      {!open && (
        <p className="mt-2 text-base text-ink-soft">{t('들어온 학생은 계속 답할 수 있고, 새로 들어올 수는 없습니다.')}</p>
      )}
      <p role="alert" className="mt-2 text-base font-semibold text-danger empty:hidden">
        {error}
      </p>
      <QRCodeCanvas ref={canvas} value={joinUrl(location, code)} size={900} level="M" marginSize={2} hidden aria-hidden />
    </section>
  );
}
