import { useEffect, useState, type ReactNode } from 'react';
import type { LiveQuestion, Room } from '../data';
import { useQuestions, useRoomBackend } from '../data/hooks';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY } from './buttons';
import { ClassroomButton } from './ClassroomButton';
import { CHOICE_VIEWS, QuestionBoard, SHOWN } from './QuestionBoard';
import { ResultCard } from './ResultCard';
import { useAction } from './useAction';
import { useChoiceView } from './useChoiceView';
import { useRounds } from './useRounds';
import { useStageScale } from './useStageScale';
import { ViewSwitch } from './ViewSwitch';

const LINK = 'min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4';
const COMPACT = 'max-sm:min-h-12 max-sm:px-1 max-sm:text-base max-sm:leading-tight';

/**
 * 낸 문제의 결과를 바둑판처럼 모아 보는 교수 화면.
 * 하나를 누르면 그 결과가 강의실 화면에 뜨고, 바둑판은 그대로 남아 다른 문제를 이어서 고른다.
 */
export function GroupResults({
  room,
  live,
  practice,
  onLeave,
}: {
  room: Room;
  /** 강의실 화면에 띄운 결과. 없으면 null */
  live: LiveQuestion | null;
  /** 연습 중이면 연습을 끝내는 링크 */
  practice?: ReactNode;
  onLeave: () => void;
}) {
  useStageScale();
  const backend = useRoomBackend();
  const [view, setView] = useChoiceView();
  const { questions, failed } = useQuestions(room.code);
  const { busy, error, run } = useAction();
  const [large, setLarge] = useState(false);
  useEffect(() => void scrollTo(0, 0), [large]);

  const all = (questions ?? []).map((question, index) => ({ question, number: index + 1 }));
  const asked = all.filter(({ question }) => question.asked);
  const picked = all.find(({ question }) => question.id === live?.baseId);
  const correct = picked?.question.answer ?? null;
  const zoomed = large && live !== null;
  const problem = failed ? '문제를 읽지 못했습니다. 화면을 새로고침해 주세요.' : error;

  const clear = () => {
    setLarge(false);
    void run(() => backend.endQuestion(room.code));
  };
  const leave = () =>
    void run(async () => {
      if (live) await backend.endQuestion(room.code);
      onLeave();
    });

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-6 border-b border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-2 sm:py-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-6">
          <span className="max-sm:hidden">
            <Brand />
          </span>
          <h1 className="text-2xl font-bold">결과 모아 보기</h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-6">
          <ClassroomButton room={room} live={live} practice={!!practice} className={LINK}>
            강의실 화면
          </ClassroomButton>
          <button type="button" className={LINK} disabled={busy} onClick={leave}>
            {practice ? '연습 화면' : '입장 화면'}
          </button>
        </div>
      </header>

      {zoomed && <Large code={room.code} live={live} />}
      {/* 크게 보는 동안에도 남겨 두어, 돌아올 때 답을 다시 읽지 않는다. */}
      <section hidden={zoomed} className="flex-1 px-[clamp(1.25rem,4vw,4rem)] py-4 sm:py-6">
        {asked.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <p className="min-w-0 flex-1 basis-72 text-lg text-ink-soft">
                결과를 누르면 강의실 화면에 나타납니다. 누르기 전에는 이 화면에만 보입니다.
              </p>
              {asked.some(({ question }) => question.type === 'choice') && (
                <div className="flex items-center gap-3">
                  <span className="text-lg font-semibold">객관식 차트</span>
                  <ViewSwitch label="차트 모양" options={CHOICE_VIEWS} value={view} onChange={setView} />
                </div>
              )}
            </div>
            <ol
              aria-label="문제별 결과"
              className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] sm:gap-5"
            >
              {asked.map(({ question, number }) => (
                <ResultCard
                  key={question.id}
                  code={room.code}
                  question={question}
                  number={number}
                  shown={question.id === live?.baseId}
                  correct={question.id === live?.baseId ? live.answer : null}
                  view={view}
                  disabled={busy}
                  onPick={() => {
                    if (question.id === live?.baseId) return;
                    void run(() => backend.reviewQuestion(room.code, question));
                  }}
                />
              ))}
            </ol>
          </>
        ) : (
          questions && <p className="text-xl font-semibold">아직 낸 문제가 없습니다. 문제를 내면 여기에 결과가 모입니다.</p>
        )}
      </section>

      {(live || problem || practice) && (
        <footer className="tall:sticky tall:bottom-0 border-t border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-3 sm:py-4">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <p className="flex flex-wrap gap-x-4 text-lg font-semibold empty:hidden">
              {live && <span className="max-sm:hidden">강의실에 {picked ? `${picked.number}번 문제` : '결과'} 표시 중</span>}
              {practice && <span className="text-base leading-7">연습 중 · {practice}</span>}
            </p>
            <p role="alert" className="text-xl font-semibold text-danger empty:hidden">
              {problem}
            </p>
            {live?.round === 2 && zoomed && (
              <ViewSwitch
                label="보일 결과"
                options={SHOWN}
                value={live.shown}
                onChange={(shown) => void run(() => backend.updateLive(room.code, { shown }))}
              />
            )}
            {live && (
              <div className="grid w-full auto-cols-fr grid-flow-col gap-2 sm:ml-auto sm:flex sm:w-auto sm:flex-wrap sm:gap-3">
                <button type="button" className={`${SECONDARY} ${COMPACT}`} disabled={busy} onClick={clear}>
                  강의실에서 내리기
                </button>
                {correct !== null && (
                  <button
                    type="button"
                    className={`${SECONDARY} ${COMPACT}`}
                    disabled={busy}
                    onClick={() =>
                      void run(() =>
                        backend.updateLive(room.code, { answer: live.answer === null ? correct : null }),
                      )
                    }
                  >
                    {live.answer === null ? '정답 보이기' : '정답 숨기기'}
                  </button>
                )}
                {picked && !picked.question.revoted && room.entry !== 'ended' && (
                  <button
                    type="button"
                    className={`${SECONDARY} ${COMPACT}`}
                    disabled={busy}
                    onClick={() =>
                      void run(() =>
                        backend.startQuestion(room.code, picked.question, {
                          showResult: false,
                          once: room.settings.once,
                          round: 2,
                        }),
                      )
                    }
                  >
                    토론하고 다시 투표
                  </button>
                )}
                <button type="button" className={`${PRIMARY} ${COMPACT}`} onClick={() => setLarge(!zoomed)}>
                  {zoomed ? '모든 결과 보기' : '크게 보기'}
                </button>
              </div>
            )}
          </div>
        </footer>
      )}
    </main>
  );
}

/** 강의실에 띄운 결과를 교수 화면에서도 크게 본다. 차트 모양을 바꾸고 주관식 답을 숨길 수 있다. */
function Large({ code, live }: { code: string; live: LiveQuestion }) {
  const { values, first } = useRounds(code, live);
  return (
    <QuestionBoard key={live.questionId} code={code} live={live} values={values} first={first} showResult readOnly={false} />
  );
}
