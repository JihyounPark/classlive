import { useEffect, useState } from 'react';
import { DANGER, SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { useAction } from './useAction';
import { t } from '../i18n';

/** 지우기 전에 무엇이 사라지는지 보여 주고 한 번 더 묻는다. */
export function ConfirmDelete({
  title,
  confirm,
  count,
  describe,
  onConfirm,
  onClose,
}: {
  title: string;
  confirm: string;
  /** 함께 지워질 답의 수를 서버에서 센다. 답과 상관없는 것을 지울 때는 없다. */
  count?: () => Promise<number>;
  describe: (answers: number) => string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [answers, setAnswers] = useState<number | 'failed' | null>(count ? null : 0);
  const { busy, error, run } = useAction();
  useEffect(() => {
    let current = true;
    count?.().then(
      (value) => current && setAnswers(value),
      () => current && setAnswers('failed'),
    );
    return () => {
      current = false;
    };
    // 창을 연 순간의 수를 한 번만 센다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Dialog label={title} onClose={() => !busy && onClose()}>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-3 text-lg">
        {answers === null && t('받은 답을 세는 중')}
        {answers === 'failed' && t('받은 답을 세지 못했습니다. 인터넷을 확인하고 창을 닫은 뒤 다시 눌러 주세요.')}
        {typeof answers === 'number' && describe(answers)}
      </p>
      <p className="mt-2 text-lg font-semibold text-danger">{t('지우면 되돌릴 수 없습니다.')}</p>
      {error && (
        <p role="alert" className="mt-2 text-lg font-semibold text-danger">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" className={SECONDARY} disabled={busy} onClick={onClose}>{t('취소')}</button>
        <button
          type="button"
          className={DANGER}
          disabled={busy || typeof answers !== 'number'}
          onClick={() =>
            void run(
              async () => {
                await onConfirm();
                onClose();
              },
              () => t('다 지우지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'),
            )
          }
        >
          {busy ? t('지우는 중') : confirm}
        </button>
      </div>
    </Dialog>
  );
}
