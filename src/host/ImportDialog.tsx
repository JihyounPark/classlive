import { useState } from 'react';
import type { QuestionDraft } from '../data';
import { useLibrary } from '../data/hooks';
import { PRIMARY, SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { pickedQuestions, type Picks } from './pick';
import { QuestionPicker } from './QuestionPicker';
import { useAction } from './useAction';

/** 이미 만든 방에 만들어 둔 문제를 더 넣는다. */
export function ImportDialog({
  onImport,
  onClose,
}: {
  onImport: (drafts: QuestionDraft[]) => Promise<void>;
  onClose: () => void;
}) {
  const { library, failed } = useLibrary();
  const [picks, setPicks] = useState<Picks>([]);
  const { busy, error, run } = useAction();
  const picked = library ? pickedQuestions(library, picks) : [];

  return (
    <Dialog label="만들어 둔 문제 가져오기" onClose={() => !busy && onClose()} className="max-w-2xl">
      <h2 className="mb-4 text-2xl font-bold">만들어 둔 문제 가져오기</h2>
      {library && <QuestionPicker library={library} picks={picks} onChange={setPicks} />}
      {!library && !failed && <p className="text-lg text-ink-soft">불러오는 중</p>}
      <p role="alert" className="mt-2 text-lg font-semibold text-danger">
        {failed ? '문제를 읽지 못했습니다. 화면을 새로고침해 주세요.' : error}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button type="button" className={SECONDARY} disabled={busy} onClick={onClose}>
          취소
        </button>
        <button
          type="button"
          className={PRIMARY}
          disabled={busy || picked.length === 0}
          onClick={() =>
            void run(async () => {
              await onImport(picked);
              onClose();
            })
          }
        >
          {picked.length ? `문제 ${picked.length}개 가져오기` : '가져오기'}
        </button>
      </div>
    </Dialog>
  );
}
