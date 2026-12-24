import type { QuestionDraft } from '../data';
import { useLibrary } from '../data/hooks';
import { PRIMARY, SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { GroupPicker, PickedRows } from './QuestionPicker';
import { useAction } from './useAction';
import { usePicks } from './usePicks';
import { t } from '../i18n';

/** 이미 만든 방에 만들어 둔 문제를 더 넣는다. */
export function ImportDialog({
  onImport,
  onClose,
}: {
  onImport: (drafts: QuestionDraft[]) => Promise<void>;
  onClose: () => void;
}) {
  const { library, failed } = useLibrary();
  const { picks, setPicks, setTime, listed, picked } = usePicks(library);
  const { busy, error, run } = useAction();

  return (
    <Dialog label={t('만들어 둔 문제 가져오기')} onClose={() => !busy && onClose()} className="max-w-3xl">
      <h2 className="mb-4 text-2xl font-bold">{t('만들어 둔 문제 가져오기')}</h2>
      {library && (
        <div className="grid grid-cols-1 gap-4">
          <GroupPicker library={library} picks={picks} onChange={setPicks} />
          <div>
            <PickedRows rows={listed} picks={picks} onChange={setPicks} onTime={setTime} />
          </div>
        </div>
      )}
      {!library && !failed && <p className="text-lg text-ink-soft">{t('불러오는 중')}</p>}
      <p role="alert" className="mt-2 text-lg font-semibold text-danger">
        {failed ? t('문제를 읽지 못했습니다. 화면을 새로고침해 주세요.') : error}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button type="button" className={SECONDARY} disabled={busy} onClick={onClose}>{t('취소')}</button>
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
          {picked.length ? t('문제 {1}개 가져오기', picked.length) : t('가져오기')}
        </button>
      </div>
    </Dialog>
  );
}
