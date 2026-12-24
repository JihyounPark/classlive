import { startTransition, useEffect, useOptimistic, useRef, useState, type ReactNode } from 'react';
import type { LiveChange, LiveQuestion, Room, RoomSettings } from '../data';
import { CARD, PRIMARY, SECONDARY } from './buttons';
import { isTouchDevice, openClassroom, useClassroomOpen } from './classroom-window';
import { ClassroomView } from './Classroom';
import { ClassroomPreview } from './ClassroomPreview';
import { CHOICE_VIEWS, SHOWN } from './QuestionBoard';
import { BOX } from './QuestionPicker';
import { Chip } from './Step';
import { ViewSwitch } from './ViewSwitch';
import { t } from '../i18n';

type Mode = 'qr' | 'question' | 'result';

const HINT = 'text-base leading-snug text-ink-soft';

function Check({
  checked,
  disabled = false,
  onChange,
  children,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => Promise<void>;
  children: ReactNode;
}) {
  // 저장된 값이 돌아올 때까지 기다리면 눌러도 체크가 늦게 바뀐다.
  const [shown, setShown] = useOptimistic(checked);
  return (
    <label className={`flex min-h-10 short:min-h-9 cursor-pointer items-center gap-3 text-base font-semibold ${disabled ? 'text-ink-soft' : ''}`}>
      <input
        type="checkbox"
        className={BOX}
        checked={shown}
        disabled={disabled}
        onChange={({ target }) => {
          const next = target.checked;
          startTransition(async () => {
            setShown(next);
            await onChange(next);
          });
        }}
      />
      {children}
    </label>
  );
}

/** 프로젝터에 띄운 강의실 화면을 다루는 유일한 칸. 창을 열고, 지금 보일 것 하나를 고른다. */
export function ScreenCard({
  room,
  live,
  correct,
  practice,
  onChange,
  onSettings,
}: {
  room: Room;
  live: LiveQuestion | null;
  /** 지금 문제의 정답 보기 번호 */
  correct: number | null;
  practice: boolean;
  onChange: (change: LiveChange) => Promise<void>;
  onSettings: (settings: RoomSettings) => Promise<void>;
}) {
  const open = useClassroomOpen(room.code);
  const [touch] = useState(isTouchDevice);
  const [large, setLarge] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const { settings } = room;
  const mode: Mode = !live || live.qr ? 'qr' : live.showResult ? 'result' : 'question';
  const view = (still: boolean) => <ClassroomView room={room} live={live} practice={practice} still={still} />;

  return (
    <section
      aria-label={t('강의실 화면')}
      className={`${CARD} flex flex-1 flex-col gap-2.5 border-2 border-accent! lg:p-4 short:gap-1.5 short:py-3`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold whitespace-nowrap">{t('강의실 화면')}</h2>
        {/* 다른 기기에서 띄운 창은 알 수 없으므로, 창을 띄울 수 없는 휴대폰에서는 말하지 않는다. */}
        {!touch && <Chip tone={open ? 'good' : 'bad'}>{open ? t('창 열림') : t('창 닫힘')}</Chip>}
      </div>
      <div className="mx-auto w-full p-1 short:max-w-48">
        <ClassroomPreview>{view(true)}</ClassroomPreview>
      </div>
      {touch ? (
        <button type="button" className={`${SECONDARY} min-h-12! px-2! text-lg!`} onClick={() => setLarge(true)}>{t('크게 미리 보기')}</button>
      ) : (
        !open && (
          <button
            type="button"
            className={`${PRIMARY} min-h-12! px-2! text-lg! short:min-h-11!`}
            onClick={() => setBlocked(!openClassroom(room.code))}
          >{t('강의실 창 열기')}</button>
        )
      )}
      <ViewSwitch
        compact
        label={t('지금 보일 것')}
        options={[
          { value: 'qr', label: 'QR' },
          { value: 'question', label: t('문제만'), disabled: !live },
          { value: 'result', label: t('문제+결과'), disabled: !live },
        ]}
        value={mode}
        onChange={(next: Mode) => {
          if (live) void onChange(next === 'qr' ? { qr: true } : { qr: false, showResult: next === 'result' });
        }}
      />
      {mode === 'qr' && (
        <p className={HINT}>
          {blocked && !open
            ? t('브라우저가 새 창을 막았습니다. 주소창의 팝업 차단을 풀거나, 위의 “QR 이미지 저장”으로 받은 그림을 띄우세요.')
            : touch
              ? t('프로젝터에는 컴퓨터에서 이 방을 열어 강의실 창을 띄우세요. 이 휴대폰으로 그 창을 바꿀 수 있습니다.')
              : open
                ? live
                  ? t('문제를 다시 보이려면 “문제만”을 누르세요.')
                  : t('퀴즈를 시작하면 문제로 저절로 바뀝니다.')
                : t('새 창을 프로젝터로 옮겨 “전체 화면”을 누르세요. 창이 열리지 않으면 “QR 이미지 저장”으로 받은 그림을 띄우세요.')}
        </p>
      )}
      {mode === 'question' && (
        <div>
          <Check checked={settings.reveal} onChange={(reveal) => onSettings({ ...settings, reveal })}>{t('한 문제가 끝나면 결과 표시하기')}</Check>
          <p className={HINT}>
            {settings.reveal
              ? t('마감하면 결과로 바뀌고, 다음 문제를 시작하면 다시 문제만 보입니다.')
              : t('마감해도 문제만 보입니다. 결과는 “문제+결과”를 누르면 나옵니다.')}
          </p>
        </div>
      )}
      {mode === 'result' && live && (
        <div className="grid gap-1.5">
          {live.round === 2 && !live.open && (
            <ViewSwitch
              compact
              label={t('보일 투표')}
              options={SHOWN}
              value={live.shown}
              onChange={(shown) => void onChange({ shown })}
            />
          )}
          {live.type === 'choice' && !(live.round === 2 && live.shown === 'both') && (
            <div className="flex items-center justify-between gap-3 text-base font-semibold">{t('차트')}<ViewSwitch
                compact
                label={t('차트 모양')}
                options={CHOICE_VIEWS}
                value={settings.chart}
                onChange={(chart) => void onSettings({ ...settings, chart })}
              />
            </div>
          )}
          {correct !== null && (
            <Check
              checked={live.answer !== null}
              // 답을 받는 동안 공개하면 보고 고칠 수 있다.
              disabled={live.open}
              onChange={(show) => onChange({ answer: show ? correct : null })}
            >{t('정답 표시')}{live.open && t(' (마감한 뒤에)')}
            </Check>
          )}
          <Check checked={settings.stats} onChange={(stats) => onSettings({ ...settings, stats })}>{t('다음 문제부터 투표 중에도 결과 보이기')}</Check>
        </div>
      )}
      {large && <Large onClose={() => setLarge(false)}>{view(false)}</Large>}
    </section>
  );
}

/** 화면을 모두 덮는다. 휴대폰의 뒤로 가기로도 닫힌다. */
function Large({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={t('강의실 화면 미리 보기')}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-page p-0 text-left text-ink"
    >
      <div className="sticky top-0 z-10 flex min-h-14 items-center justify-between gap-4 bg-ink px-5 text-lg font-semibold text-white">
        <span>{t('강의실 화면 미리 보기')}</span>
        <button type="button" className="min-h-12 shrink-0 font-bold underline underline-offset-4" onClick={onClose}>{t('교수 화면으로')}</button>
      </div>
      {children}
    </dialog>
  );
}
