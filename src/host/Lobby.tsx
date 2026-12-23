import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { backend, type Room, type SavedQuestion } from '../data';
import { useJoined, useQuestions } from '../data/hooks';
import { RoomCode } from '../ui/RoomCode';
import { secondsText } from '../ui/time';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY } from './buttons';
import { ClassroomButton, isTouchDevice } from './ClassroomButton';
import { Dialog } from './Dialog';
import { joinAddress } from './JoinGuide';
import { JoinQr } from './JoinQr';
import { PreviewDialog } from './PreviewDialog';
import { ScreenHelp, StatsChoice } from './ScreenSetup';
import { SettingsDialog } from './SettingsDialog';
import { readScreenStats } from './useScreenStats';
import { useAction } from './useAction';

const LINK =
  'inline-flex min-h-12 items-center text-lg font-semibold text-accent-deep underline underline-offset-4';
const CARD = 'min-w-0 rounded-3xl border border-line bg-surface p-5 lg:p-6';
const SMALL_BUTTON = `${SECONDARY} flex min-h-12! items-center justify-center px-2! text-lg!`;

/** 문항마다 다르면 가장 짧은 것과 긴 것을 적는다. */
function timeSummary(questions: SavedQuestion[]): string {
  const times = [...new Set(questions.map(({ seconds }) => seconds))];
  if (times.length === 1) return secondsText(times[0]!);
  const limited = times.filter((seconds) => seconds !== null).sort((a, b) => a - b);
  if (times.includes(null)) return '문항별로 다름';
  return `문항별 ${secondsText(limited[0]!)}~${secondsText(limited.at(-1)!)}`;
}

function Step({ number, children }: { number: number; children: ReactNode }) {
  return (
    <h1 className="flex items-center gap-3 text-xl font-bold">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-white">{number}</span>
      {children}
    </h1>
  );
}

/** 학생을 입장시키고 퀴즈를 시작하는 대기 화면. 그대로 공유해도 되게 아직 내지 않은 문제는 보여 주지 않는다. */
export function Lobby({ room }: { room: Room }) {
  const { code, entry, settings, title } = room;
  const { questions, failed } = useQuestions(code);
  const joined = useJoined(code);
  const { busy, error, run } = useAction();
  const [dialog, setDialog] = useState<'settings' | 'preview' | 'end' | null>(null);
  const index = questions?.findIndex((question) => !question.asked) ?? -1;
  const next = questions?.[index];
  const asked = questions?.some((question) => question.asked);
  const problem = failed ? '문제를 읽지 못했습니다. 화면을 새로고침해 주세요.' : error;
  const close = () => setDialog(null);
  const ended = entry === 'ended';

  const links = (
    <>
      {asked && (
        <Link to={`/host/${code}/results`} className={LINK}>
          낸 문제 결과 모아 보기
        </Link>
      )}
    </>
  );

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-6 px-5 py-2 lg:border-b lg:border-line lg:bg-surface lg:px-7">
        <div className="flex min-w-0 flex-wrap items-center gap-x-5">
          <Brand />
          <p className="min-w-0 text-xl font-bold">{title}</p>
        </div>
        <Link to="/host/rooms" className={`${LINK} shrink-0`}>
          다른 방
        </Link>
      </header>

      {ended ? (
        <section className="m-auto grid max-w-xl justify-items-center gap-4 px-5 py-10 text-center">
          <RoomCode code={code} size="small" />
          <h1 className="text-3xl font-bold">끝난 방입니다</h1>
          <p className="text-lg text-ink-soft">
            학생은 이 번호로 들어올 수 없습니다. 저장된 결과는 이 방을 만든 계정으로 로그인해야 볼 수 있습니다.
          </p>
          {links}
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className={SECONDARY}
              disabled={busy}
              onClick={() => void run(() => backend.setEntry(code, 'open'))}
            >
              방 다시 열기
            </button>
            <Link to={`/host/${code}/edit`} className={`${SECONDARY} flex items-center`}>
              문제 목록 ({questions?.length ?? 0}개)
            </Link>
          </div>
          <p role="alert" className="text-lg font-semibold text-danger empty:hidden">
            {problem}
          </p>
        </section>
      ) : (
        <div className="mx-auto grid w-full max-w-[90rem] flex-1 content-start gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-6 lg:px-7">
          <section className={CARD}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <Step number={1}>학생 입장시키기</Step>
              <p className="text-lg font-semibold tabular-nums">
                <strong data-testid="joined-count" className="text-4xl text-open">
                  {joined ?? '-'}
                </strong>
                명 들어옴
              </p>
            </div>
            {/* 휴대폰에서는 QR을 줄여 시작 버튼이 한 화면에 들어오게 한다. */}
            <div className="mt-3 flex items-center justify-center gap-4 rounded-2xl border-ink bg-page p-3 sm:gap-8 lg:border-8 lg:p-5">
              {entry === 'locked' ? (
                <p className="py-10 text-center text-2xl font-bold">
                  입장이 마감되었습니다
                  <span className="mt-2 block text-lg font-normal text-ink-soft">
                    이미 들어온 학생은 계속 답할 수 있습니다.
                  </span>
                </p>
              ) : (
                <>
                  <JoinQr code={code} className="w-28 min-w-0 sm:w-48 lg:w-[min(26vw,42dvh)]" />
                  <div className="flex min-w-0 flex-col items-center gap-2 text-center">
                    <p className="text-lg leading-snug font-bold max-sm:hidden lg:text-2xl">
                      카메라로 QR을 찍거나
                      <br />
                      접속해 방 번호를 입력하세요
                    </p>
                    <p className="text-base font-semibold break-all text-accent-deep lg:text-lg">{joinAddress()}</p>
                    <RoomCode code={code} size="medium" />
                  </div>
                </>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <ClassroomButton
                room={room}
                live={null}
                practice={false}
                className={`${PRIMARY} min-w-0 flex-1 basis-60 px-3!`}
              >
                {isTouchDevice() ? 'QR 크게 보기' : '강의실 화면에 QR 띄우기'}
              </ClassroomButton>
              <button
                type="button"
                className={SMALL_BUTTON}
                disabled={busy}
                onClick={() => void run(() => backend.setEntry(code, entry === 'open' ? 'locked' : 'open'))}
              >
                {entry === 'open' ? '입장 마감' : '입장 다시 열기'}
              </button>
              <ScreenHelp className={LINK} />
            </div>
            <p className="mt-1 text-base text-ink-soft max-lg:hidden">
              강의실 화면은 한 번만 띄우면 됩니다. 퀴즈를 시작하면 같은 화면이 문제와 결과로 저절로 바뀝니다.
            </p>
          </section>

          <section className={`${CARD} flex flex-col gap-3`}>
            <Step number={2}>퀴즈 시작하기</Step>
            {questions && questions.length > 0 && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-lg [&>dd]:text-right [&>dd]:font-bold [&>dt]:text-ink-soft">
                <dt>풀이 시간</dt>
                <dd>{timeSummary(questions)}</dd>
                <dt>답 내는 방식</dt>
                <dd>{settings.once ? '한 번만' : '시간 안에 계속 바꿈'}</dd>
                <dt>다음 문제</dt>
                <dd>{settings.auto ? '자동으로 넘기기' : '직접 넘기기'}</dd>
              </dl>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={SMALL_BUTTON} onClick={() => setDialog('settings')}>
                설정 바꾸기
              </button>
              {!!questions?.length && (
                <button type="button" className={SMALL_BUTTON} onClick={() => setDialog('preview')}>
                  문제 미리보기
                </button>
              )}
              {questions && (
                <Link
                  to={`/host/${code}/edit`}
                  className={questions.length ? `${SMALL_BUTTON} col-span-2` : `${PRIMARY} flex min-h-12! items-center justify-center px-2! text-lg!`}
                >
                  {questions.length ? `문제 목록 (${questions.length}개)` : '문제 넣기'}
                </Link>
              )}
            </div>
            <div className="border-t border-line pt-3">
              <StatsChoice />
            </div>
            <p role="alert" className="text-lg font-semibold text-danger empty:hidden">
              {problem}
            </p>
            {next && (
              // 휴대폰에서는 내려 보지 않아도 시작할 수 있게 아래에 붙여 둔다.
              <div className="max-lg:sticky max-lg:bottom-0 max-lg:-mx-5 max-lg:border-t max-lg:border-line max-lg:bg-surface max-lg:px-5 max-lg:py-3">
                <button
                  type="button"
                  className={`${PRIMARY} w-full text-2xl!`}
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      backend.startQuestion(code, next, { showResult: readScreenStats(), once: settings.once }),
                    )
                  }
                >
                  {index === 0 ? '퀴즈 시작' : `${index + 1}번 문제부터 이어서 시작`}
                </button>
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-x-6">
              {links}
              {!!questions?.length && (
                <Link to={`/host/${code}/practice`} className={LINK}>
                  가상 학생 50명으로 연습하기
                </Link>
              )}
              <button type="button" className={`${LINK} text-ink-soft`} onClick={() => setDialog('end')}>
                방 끝내기
              </button>
            </div>
          </section>
        </div>
      )}

      {dialog === 'settings' && (
        <SettingsDialog
          settings={settings}
          onSave={(changed) => backend.saveSettings(code, changed)}
          onClose={close}
        />
      )}
      {dialog === 'preview' && questions && (
        <PreviewDialog
          questions={questions}
          once={settings.once}
          // 이미 낸 문제는 고치면 답이 지워질 수 있어 문제 목록에서 확인하고 고친다.
          canEdit={(question) => !question.asked}
          onSave={(question, draft) => backend.updateQuestion(code, question, draft)}
          onClose={close}
        />
      )}
      {dialog === 'end' && (
        <EndRoom onConfirm={() => backend.setEntry(code, 'ended')} onClose={close} />
      )}
    </main>
  );
}

/** 방을 끝낸다. 되돌릴 수 있으므로 지울 때보다 가볍게 묻는다. */
function EndRoom({ onConfirm, onClose }: { onConfirm: () => Promise<void>; onClose: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <Dialog label="방을 끝낼까요?" onClose={() => !busy && onClose()}>
      <h2 className="text-2xl font-bold">방을 끝낼까요?</h2>
      <p className="mt-3 text-lg">
        학생은 더 들어올 수 없고, 보던 화면도 끝난 화면으로 바뀝니다. 문제와 결과는 그대로 남고, 나중에 다시 열 수
        있습니다.
      </p>
      <p role="alert" className="mt-2 text-lg font-semibold text-danger empty:hidden">
        {error}
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className={SECONDARY} disabled={busy} onClick={onClose}>
          취소
        </button>
        <button
          type="button"
          className={PRIMARY}
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await onConfirm();
              onClose();
            })
          }
        >
          끝내기
        </button>
      </div>
    </Dialog>
  );
}
