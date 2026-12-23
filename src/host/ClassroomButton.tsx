import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { LiveQuestion, Room } from '../data';
import { ClassroomView } from './Classroom';
import { openClassroom } from './open-classroom';

/** 휴대폰과 태블릿은 창을 나란히 둘 수 없어, 새 탭을 열면 교수 화면이 가려진다. */
export const isTouchDevice = () => matchMedia('(hover: none) and (pointer: coarse)').matches;

/** 강의실 화면을 연다. 컴퓨터에서는 새 창으로, 휴대폰에서는 그 자리에서 미리 보여 준다. */
export function ClassroomButton({
  room,
  live,
  practice,
  className,
  children,
}: {
  room: Room;
  live: LiveQuestion | null;
  practice: boolean;
  className: string;
  children: ReactNode;
}) {
  const [preview, setPreview] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => (isTouchDevice() ? setPreview(true) : openClassroom(room.code))}
      >
        {children}
      </button>
      {preview && (
        <Preview onClose={() => setPreview(false)}>
          <ClassroomView room={room} live={live} practice={practice} />
        </Preview>
      )}
    </>
  );
}

/** 화면을 모두 덮는다. 휴대폰의 뒤로 가기로도 닫힌다. */
function Preview({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="강의실 화면 미리 보기"
      onCancel={(event) => {
        // 안에 띄운 QR 창을 닫을 때는 그 창만 닫는다.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-page p-0 text-left text-ink"
    >
      <div className="sticky top-0 z-10 flex min-h-14 items-center justify-between gap-4 bg-ink px-5 text-lg font-semibold text-white">
        <span>강의실 화면 미리 보기</span>
        <button
          type="button"
          className="min-h-12 shrink-0 font-bold underline underline-offset-4"
          onClick={onClose}
        >
          교수 화면으로
        </button>
      </div>
      {children}
    </dialog>
  );
}
