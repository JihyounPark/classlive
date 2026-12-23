import type { Entry } from '../data';
import { RoomCode } from '../ui/RoomCode';
import { SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { JoinQr } from './JoinQr';

/** 늦게 온 학생에게 보여 줄 QR. 교수 화면에서는 강의실에 띄우거나 입장을 마감할 수도 있다. */
export function QrDialog({
  code,
  controls,
  onClose,
}: {
  code: string;
  controls?: {
    onClassroom: boolean;
    setOnClassroom: (show: boolean) => void;
    /** 연습 중에는 실제 방의 입장을 바꾸지 않는다. */
    entry?: Entry;
    setEntry: (entry: Entry) => void;
    disabled: boolean;
  };
  onClose: () => void;
}) {
  return (
    <Dialog label="입장 QR 코드" onClose={onClose} className="max-w-fit">
      <div className="flex flex-col items-center gap-4">
        <JoinQr code={code} className="w-[min(60dvh,75vw)]" />
        <RoomCode code={code} size="small" />
        {controls?.entry === 'locked' && (
          <p className="text-lg font-semibold text-danger">입장 마감 중이라 새로 들어올 수 없습니다.</p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          {controls && (
            <button
              type="button"
              className={SECONDARY}
              disabled={controls.disabled}
              onClick={() => controls.setOnClassroom(!controls.onClassroom)}
            >
              {controls.onClassroom ? '강의실 QR 내리기' : '강의실에 QR 띄우기'}
            </button>
          )}
          {controls?.entry && (
            <button
              type="button"
              className={SECONDARY}
              disabled={controls.disabled}
              onClick={() => controls.setEntry(controls.entry === 'open' ? 'locked' : 'open')}
            >
              {controls.entry === 'open' ? '입장 마감' : '입장 다시 열기'}
            </button>
          )}
          <button type="button" className={SECONDARY} onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </Dialog>
  );
}
