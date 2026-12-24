import { DANGER, PRIMARY, SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { useAction } from './useAction';
import { t } from '../i18n';

/** 되돌리기 어려운 진행을 하기 전에 무엇이 달라지는지 알리고 묻는다. */
export function ConfirmStep({
  title,
  text,
  cancel = t('취소'),
  confirm,
  danger = false,
  other,
  onConfirm,
  onClose,
}: {
  title: string;
  text: string;
  cancel?: string;
  confirm: string;
  danger?: boolean;
  /** 멈추거나 진행하는 것 말고 고를 수 있는 다른 길 */
  other?: { label: string; onChoose: () => Promise<void> };
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, run } = useAction();
  const choose = (action: () => Promise<void>) =>
    void run(async () => {
      await action();
      onClose();
    });
  return (
    <Dialog label={title} onClose={() => !busy && onClose()} className={other ? 'max-w-2xl' : 'max-w-lg'}>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-3 text-lg">{text}</p>
      <p role="alert" className="mt-2 text-lg font-semibold text-danger empty:hidden">
        {error}
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-3 max-sm:grid max-sm:justify-stretch">
        <button type="button" className={SECONDARY} disabled={busy} onClick={onClose}>
          {cancel}
        </button>
        {other && (
          <button type="button" className={SECONDARY} disabled={busy} onClick={() => choose(other.onChoose)}>
            {other.label}
          </button>
        )}
        <button
          type="button"
          className={danger ? DANGER : PRIMARY}
          disabled={busy}
          onClick={() => choose(onConfirm)}
        >
          {confirm}
        </button>
      </div>
    </Dialog>
  );
}

type Step = { onConfirm: () => Promise<void>; onClose: () => void };

/** 투표 중에 나갈 때 */
export const ConfirmStop = (step: Step) => (
  <ConfirmStep
    {...step}
    danger
    title={t('퀴즈가 진행 중입니다')}
    text={t('지금 나가면 진행 중인 투표가 중지되고, 학생은 더 답하거나 새로 들어올 수 없습니다. 받은 답과 들어온 학생은 그대로 남아, 이전 방에서 이어서 다시 열 수 있습니다.')}
    cancel={t('계속 진행하기')}
    confirm={t('투표 종료하고 나가기')}
  />
);

const leaveLabel = () => t('끝내지 않고 그냥 나가기');
const leaveNote = () => t('“{1}”를 누르면 학생 기록까지 그대로 남아, 이전 방에서 같은 번호로 이어서 열 수 있습니다.', leaveLabel());

/** onLeave는 방 안에서 물을 때만 있다. 끝내지 않고 나간다. */
export const ConfirmEnd = ({ onLeave, ...step }: Step & { onLeave?: () => Promise<void> }) => (
  <ConfirmStep
    {...step}
    other={onLeave && { label: leaveLabel(), onChoose: onLeave }}
    danger
    title={t('이 방을 끝낼까요?')}
    text={t('들어왔던 학생 기록을 지워 이 방은 이어서 다시 열 수 없습니다. 결과는 남고, 같은 문제로 새 방은 언제든 열 수 있습니다.{1}', onLeave ? ` ${leaveNote()}` : '')}
    confirm={t('방 끝내기')}
  />
);

/** 모든 문제를 마치고 나갈 때 */
export const ConfirmFinish = ({ onLeave, ...step }: Step & { onLeave: () => Promise<void> }) => (
  <ConfirmStep
    {...step}
    other={{ label: leaveLabel(), onChoose: onLeave }}
    danger
    title={t('방을 끝내고 나갈까요?')}
    text={t('모든 문제를 마쳤습니다. 끝내면 들어왔던 학생 기록은 지워지고 이어서 다시 열 수 없습니다. 결과는 이전 방에서 계속 볼 수 있습니다. {1}', leaveNote())}
    confirm={t('끝내고 나가기')}
  />
);
