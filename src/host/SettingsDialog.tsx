import { useState } from 'react';
import type { RoomSettings } from '../data';
import { PRIMARY, SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { SettingsFields } from './SettingsFields';
import { useAction } from './useAction';

/** 만들어 둔 방의 진행 방식을 바꾼다. */
export function SettingsDialog({
  settings,
  onSave,
  onClose,
}: {
  settings: RoomSettings;
  onSave: (settings: RoomSettings) => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(settings);
  const { busy, error, run } = useAction();
  return (
    <Dialog label="퀴즈 설정" onClose={() => !busy && onClose()} className="max-w-lg">
      <h2 className="mb-4 text-2xl font-bold">퀴즈 설정</h2>
      <SettingsFields settings={draft} onChange={setDraft} />
      <p className="mt-4 text-base text-ink-soft">
        문항별 풀이 시간은 문제 목록에서 문제를 고쳐 바꿉니다.
      </p>
      <p role="alert" className="mt-2 text-lg font-semibold text-danger empty:hidden">
        {error}
      </p>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className={SECONDARY} disabled={busy} onClick={onClose}>
          취소
        </button>
        <button
          type="button"
          className={PRIMARY}
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await onSave(draft);
              onClose();
            })
          }
        >
          설정 저장
        </button>
      </div>
    </Dialog>
  );
}
