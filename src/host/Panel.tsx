import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  backend as savedBackend,
  extendTimer,
  pauseTimer,
  resumeTimer,
  type LiveChange,
  type LiveQuestion,
  type Room,
  type RoomSettings,
  type SavedQuestion,
} from '../data';
import { useJoined, useRoomBackend } from '../data/hooks';
import { RoomCode } from '../ui/RoomCode';
import { TimeBar } from '../ui/TimeBar';
import { TimeText } from '../ui/TimeText';
import { secondsText } from '../ui/time';
import { useWide } from '../ui/useMedia';
import { AllResults } from './AllResults';
import { Brand } from './Brand';
import { CARD, DANGER_LINE, LINK, PRIMARY, SECONDARY } from './buttons';
import { ConfirmEnd, ConfirmFinish, ConfirmStep, ConfirmStop } from './ConfirmStep';
import { EntryCard } from './EntryCard';
import { ImportDialog } from './ImportDialog';
import { MoreMenu } from './MoreMenu';
import { PreviewDialog } from './PreviewDialog';
import { QuestionBoard } from './QuestionBoard';
import { QuickSettings } from './QuickSettings';
import { rememberSettings } from './room-settings';
import { ScreenCard } from './ScreenCard';
import { Chip, Step } from './Step';
import { TimeSelect } from './TimeSelect';
import { useAction } from './useAction';
import { useAutopilot, useProgress } from './useAutopilot';
import { useHideContent } from './useHideContent';
import { useRounds } from './useRounds';
import { useSettled } from './useSettled';
import { ViewSwitch } from './ViewSwitch';
import { englishOf, missingEnglish, originalOf } from '../data/english';
import { t } from '../i18n';

const SMALL_BUTTON = 'min-h-12! px-1! text-lg! leading-tight short:text-base!';
const MAIN_BUTTON = 'w-full px-2!';
const TEXT_LINK = 'min-h-10 text-base font-semibold text-accent-deep underline underline-offset-4';

type Tab = 'entry' | 'run' | 'screen';
const TABS: { value: Tab; label: string }[] = [
  { value: 'entry', get label() { return t('입장'); } },
  { value: 'run', get label() { return t('진행'); } },
  { value: 'screen', get label() { return t('강의실 화면'); } },
];

/** 가상 학생으로 연습하는 중일 때만 있다. */
export interface PracticeControls {
  note: ReactNode;
  onRestart: () => void;
  onExit: () => void;
}

/**
 * 방을 연 뒤 끝낼 때까지 쓰는 교수 화면. 학생 입장, 퀴즈 진행, 투표 현황이 늘 한 화면에 있고,
 * 퀴즈를 시작해도 화면이 바뀌지 않는다. 휴대폰에서는 아래 탭 세 개로 나눈다.
 */
export function Panel({
  room,
  practice,
  onLeave,
}: {
  room: Room;
  practice?: PracticeControls;
  /** 나가거나 방을 끝낸다. 연습에는 없다. */
  onLeave?: (how: 'leaveRoom' | 'endRoom') => Promise<void>;
}) {
  const { code, live, settings } = room;
  const wide = useWide();
  const navigate = useNavigate();
  const backend = useRoomBackend();
  const progress = useProgress(room, live);
  useAutopilot(live, progress);
  const { questions, at, current, next, nextIndex, close, reopen, advance } = progress;
  const { busy: saving, error, run } = useAction();
  const settled = useSettled(`${live?.questionId} ${live?.open}`);
  const busy = saving || !settled;
  const [hidden, setHidden] = useHideContent();
  const [dialog, setDialog] = useState<'preview' | 'stop' | 'end' | 'finish' | 'import' | 'again' | null>(null);
  const [adjusting, setAdjusting] = useState(false);
  const closeDialog = () => setDialog(null);
  // 모든 문제를 마쳤으면 방을 끝낼지, 끝내지 않고 나갈지 묻는다.
  const exit = () => (done ? setDialog('finish') : void onLeave?.('leaveRoom'));
  const leave = async () => void onLeave?.('leaveRoom');
  const end = async () => void onLeave?.('endRoom');

  const asked = questions?.some((question) => question.asked) ?? false;
  const open = live?.open ?? false;
  /** 문제를 내기 시작했고 아직 낼 것이 남았거나 답을 받는 중 */
  const running = open || (asked && next !== undefined);
  const done = asked && !next && !open;

  // 투표를 시작하면 그 문제의 현황을, 이어서 연 방에서는 지난 결과를 먼저 보인다.
  const [results, setResults] = useState<'one' | 'all'>(live && !live.review ? 'one' : 'all');
  const [tab, setTab] = useState<Tab>(live || practice ? 'run' : 'entry');
  const voting = open ? live!.questionId : null;
  useEffect(() => {
    if (voting === null) return;
    setResults('one');
    setTab('run');
  }, [voting]);
  const showAll = results === 'all' && asked;

  // 문제를 낸 뒤에 번역이 끝났으면 영어로 보는 학생에게도 보낸다. 그 사이 원문을 고친 문제는 그대로 둔다.
  const late = lateEnglish(live, current);
  useEffect(() => {
    if (late) backend.updateLive(code, { en: JSON.parse(late) as LiveQuestion['en'] }).catch(() => {});
  }, [backend, code, late]);

  const change = (part: LiveChange) => run(() => backend.updateLive(code, part));
  const saveSettings = (changed: RoomSettings) =>
    run(async () => {
      if (!practice) rememberSettings(changed);
      await backend.saveSettings(code, changed);
    });
  const setTime = (ids: string[], seconds: number | null) => void run(() => backend.setSeconds(code, ids, seconds));
  const revote = (question: SavedQuestion) =>
    backend.startQuestion(code, question, {
      showResult: false,
      once: settings.once,
      round: 2,
      fresh: question.revoted,
    });

  // key가 없으면 React가 마감 전 버튼을 마감 뒤의 다른 버튼으로 바꿔 써서, 누르던 것이 엉뚱한 일을 한다.
  const button = (key: string, label: ReactNode, onClick: () => void, look = `${SECONDARY} ${SMALL_BUTTON}`) => (
    <button key={key} type="button" className={look} disabled={busy} onClick={onClick}>
      {label}
    </button>
  );
  const main = `${PRIMARY} ${MAIN_BUTTON}`;

  const status = open ? (
    <Chip tone="good">{t('답변 받는 중')}</Chip>
  ) : done ? (
    <Chip tone="plain">{t('모두 마침')}</Chip>
  ) : live && !live.review ? (
    <Chip tone="plain">{t('마감')}</Chip>
  ) : (
    <Chip tone="plain">{asked ? t('다음 문제 대기') : t('시작 전')}</Chip>
  );

  const left = questions?.filter((question) => !question.asked) ?? [];
  const quick = <QuickSettings settings={settings} left={left} onChange={(changed) => void saveSettings(changed)} onTime={setTime} />;

  const countdown = live && !open && live.timer && next && (
    <p key="countdown" className="flex flex-wrap items-center justify-between gap-x-3 text-lg font-semibold">
      <span>
        <TimeText timer={live.timer} />{' '}{t('뒤 다음 문제')}</span>
      <button type="button" className={TEXT_LINK} disabled={busy} onClick={() => void change({ timer: null })}>{t('자동 넘기기 멈추기')}</button>
    </p>
  );

  const pair = (key: string, children: ReactNode) => (
    <div key={key} className="grid grid-cols-2 gap-2">
      {children}
    </div>
  );

  /** 지금 할 수 있는 일. 가장 많이 쓰는 것을 크게 둔다. */
  function actions(): ReactNode {
    if (!questions) return null;
    if (live && open) {
      const { timer } = live;
      return (
        <div key="open" className="flex flex-wrap gap-2">
          {timer && (
            <div key="time" className="grid flex-1 basis-60 grid-cols-2 gap-2">
              {button('extend', t('+ 10초'), () => void change({ timer: extendTimer(timer, 10) }))}
              {button('pause', timer.endsAt === null ? t('시간 다시 재기') : t('시간 멈추기'), () =>
                void change({ timer: timer.endsAt === null ? resumeTimer(timer) : pauseTimer(timer) }),
              )}
            </div>
          )}
          {button('close', t('지금 마감'), () => void run(close), `${PRIMARY} flex-1 basis-44 px-2! max-lg:min-h-12!`)}
        </div>
      );
    }
    if (questions.length === 0) {
      return practice ? null : (
        <div key="empty" className="grid gap-2">
          <p className="text-lg font-semibold">{t('아직 문제가 없습니다.')}</p>
          {button('import', t('만들어 둔 문제 넣기'), () => setDialog('import'), main)}
          <Link to={`/host/${code}/edit`} className={`${SECONDARY} ${SMALL_BUTTON} flex items-center justify-center`}>{t('새 문제 쓰기')}</Link>
        </div>
      );
    }
    if (!asked && next) {
      return button(
        'start',
        t('퀴즈 시작'),
        () => void run(advance),
        `${main} max-lg:min-h-12!`,
      );
    }
    const again =
      current &&
      button('revote', current.revoted ? t('두 번째 투표 다시') : t('토론하고 다시 투표'), () =>
        // 두 번째 투표를 다시 하면 그때 받은 답이 지워지므로 먼저 묻는다.
        current.revoted ? setDialog('again') : void run(() => revote(current)),
      );
    const back = live && !live.review && button('reopen', t('마감 취소'), () => void run(reopen));
    return (
      <div key="closed" className="grid gap-2">
        {done && <p className="text-lg font-bold max-lg:hidden">{t('모든 문제를 냈습니다')}</p>}
        {next &&
          button(
            'next',
            live ? t('다음 문제 ({1}번)', nextIndex + 1) : t('{1}번 문제부터 이어서 시작', nextIndex + 1),
            () => void run(advance),
            main,
          )}
        {countdown}
        {(back || again) && pair('undo', <>{back}{again}</>)}
        {done &&
          (practice ? (
            button('restart', t('처음부터 다시'), practice.onRestart, main)
          ) : (
            <>
              {button('end', t('방 끝내기'), () => setDialog('end'), main)}
              <p className="text-base leading-snug text-ink-soft max-lg:hidden">{t('끝내면 결과만 남고 이어서 열 수 없습니다. 끝내지 않고 나갈 수도 있습니다.')}</p>
              {button('import', t('문제 더 넣기'), () => setDialog('import'))}
            </>
          ))}
      </div>
    );
  }

  const editable = !asked || adjusting;
  const list = questions && questions.length > 0 && (
    <section aria-label={t('문제 순서')} className="min-h-0">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold">{t('문제 {1}개', questions.length)}</h3>
        <span className="flex gap-4">
          <button type="button" className={TEXT_LINK} onClick={() => setHidden(!hidden)}>
            {hidden ? t('내용 보이기') : t('내용 가리기')}
          </button>
          <button type="button" className={TEXT_LINK} onClick={() => setDialog('preview')}>{t('미리보기')}</button>
        </span>
      </div>
      <ol className="mt-1 grid grid-cols-1 gap-0.5">
        {questions.map((question, index) => {
          const now = index === at && live !== null;
          return (
            <li
              key={question.id}
              aria-current={now ? 'step' : undefined}
              className={`flex min-h-11 items-center gap-2.5 short:min-h-10 rounded-lg px-2 ${now ? 'bg-accent-wash' : ''}`}
            >
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-md text-base font-bold tabular-nums ${
                  now ? 'bg-accent text-white' : 'bg-track'
                }`}
              >
                {question.asked && !now ? '✓' : index + 1}
              </span>
              <span
                className={`min-w-0 flex-1 truncate text-base font-semibold ${question.asked && !now ? 'text-ink-soft' : ''}`}
              >
                {hidden && !question.asked ? t('문제 {1} (내용 가림)', index + 1) : question.text}
              </span>
              {!question.asked && editable ? (
                <TimeSelect
                  label={t('{1}번 풀이 시간', index + 1)}
                  value={question.seconds}
                  onChange={(seconds) => setTime([question.id], seconds)}
                  className="min-h-10! border-0! bg-transparent! px-1! text-base! text-ink-soft"
                />
              ) : (
                <span className={`shrink-0 text-base font-semibold ${now ? 'text-accent-deep' : 'text-ink-soft'}`}>
                  {now && open
                    ? t('진행 중')
                    : question.revoted
                      ? t('다시 투표함')
                      : question.asked
                        ? t('완료')
                        : secondsText(question.seconds)}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );

  const adjust = asked && !done && (
    <div>
      <button type="button" aria-expanded={adjusting} className={LINK} onClick={() => setAdjusting(!adjusting)}>
        <span aria-hidden>{adjusting ? '▾' : '▸'}</span>{' '}{t('퀴즈 설정 바꾸기')}</button>
      {adjusting && (
        <>
          {quick}
          <p className="mt-2 text-base text-ink-soft">{t('다음에 시작하는 문제부터 적용됩니다.')}</p>
        </>
      )}
    </div>
  );
  const alert = (
    <p role="alert" className="text-lg font-semibold text-danger empty:hidden">
      {progress.failed ? t('문제를 읽지 못했습니다. 화면을 새로고침해 주세요.') : error}
    </p>
  );
  const which = (
    <ViewSwitch
      compact
      label={t('투표 현황 보기')}
      options={[
        { value: 'one', label: t('이 문제') },
        { value: 'all', label: t('전체 결과'), disabled: !asked },
      ]}
      value={showAll ? 'all' : 'one'}
      onChange={setResults}
    />
  );
  const board = showAll ? (
    <AllResults
      room={room}
      live={live}
      questions={questions ?? []}
      disabled={busy || open}
      onPick={(question) => void run(() => backend.reviewQuestion(code, question))}
    />
  ) : live ? (
    <LiveBoard key={live.questionId} room={room} live={live} correct={current?.answer ?? null} />
  ) : (
    <Waiting asked={asked} />
  );

  const leaving = practice ? (
    button('exit', t('연습 끝내기'), practice.onExit, `${SECONDARY} ${SMALL_BUTTON} px-4!`)
  ) : running ? (
    <>
      {button('away', t('잠깐 나갔다 오기'), () => navigate('/host/rooms'), `${SECONDARY} ${SMALL_BUTTON} px-4!`)}
      {button('stop', t('투표 종료하고 나가기'), () => setDialog('stop'), `${DANGER_LINE} ${SMALL_BUTTON} px-4!`)}
    </>
  ) : (
    <>
      {!asked && !!questions?.length && (
        <Link to={`/host/${code}/practice`} className={`${LINK} flex items-center`}>{t('가상 학생으로 연습')}</Link>
      )}
      {button('leave', t('나가기'), exit, `${SECONDARY} ${SMALL_BUTTON} px-5!`)}
    </>
  );

  const screen = (
    <ScreenCard
      room={room}
      live={live}
      correct={current?.answer ?? null}
      practice={practice !== undefined}
      onChange={change}
      onSettings={saveSettings}
    />
  );
  const entry = <EntryCard room={room} practice={practice !== undefined} />;

  const dialogs = (
    <>
      {dialog === 'preview' && questions && (
        <PreviewDialog
          questions={questions}
          edit={{
            // 이미 낸 문제는 고치면 받은 답과 맞지 않게 된다.
            can: (question) => !practice && !question.asked,
            save: (question, draft) => savedBackend.updateQuestion(code, question, draft),
          }}
          onClose={closeDialog}
        />
      )}
      {dialog === 'stop' && <ConfirmStop onConfirm={leave} onClose={closeDialog} />}
      {dialog === 'end' && <ConfirmEnd onConfirm={end} onLeave={leave} onClose={closeDialog} />}
      {dialog === 'finish' && <ConfirmFinish onConfirm={end} onLeave={leave} onClose={closeDialog} />}
      {dialog === 'import' && (
        <ImportDialog onImport={(drafts) => savedBackend.addQuestions(code, drafts)} onClose={closeDialog} />
      )}
      {dialog === 'again' && current && (
        <ConfirmStep
          danger
          title={t('두 번째 투표를 다시 할까요?')}
          text={t('두 번째 투표에서 받은 답을 지우고 새로 받습니다. 처음 투표의 답은 그대로 남습니다.')}
          confirm={t('지우고 다시 투표')}
          onConfirm={() => revote(current)}
          onClose={closeDialog}
        />
      )}
    </>
  );

  if (wide) {
    return (
      <main className="flex h-dvh flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between gap-6 border-b border-line bg-surface px-5 py-1.5">
          <div className="flex min-w-0 items-center gap-5">
            <Brand />
            <h1 className="min-w-0 truncate text-xl font-bold">{room.title}</h1>
            {practice && <div className="min-w-0 truncate text-base">{practice.note}</div>}
          </div>
          <div className="flex shrink-0 items-center gap-3">{leaving}</div>
        </header>
        <div className="grid min-h-0 flex-1 grid-cols-[clamp(17rem,24vw,21.5rem)_clamp(18rem,26vw,23.25rem)_minmax(0,1fr)] gap-3.5 p-3.5">
          <div className="flex min-h-0 flex-col gap-3.5 overflow-y-auto">
            {entry}
            {screen}
          </div>
          <section aria-label={t('퀴즈 진행')} className={`${CARD} flex min-h-0 flex-col gap-3 overflow-y-auto short:py-3`}>
            <div className="flex items-center justify-between gap-2">
              <Step number={2}>{t('퀴즈 진행')}</Step>
              {status}
            </div>
            {live && open && live.timer && (
              <div className="grid gap-2">
                <TimeText timer={live.timer} className="text-6xl leading-none" />
                <TimeBar timer={live.timer} />
              </div>
            )}
            {!asked && !!questions?.length && quick}
            {alert}
            {actions()}
            {list && <div className="border-t border-line pt-2">{list}</div>}
            {adjust}
          </section>
          <section aria-label={t('투표 현황')} className={`${CARD} flex min-h-0 flex-col gap-2 overflow-y-auto`}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <Step number={3}>{t('투표 현황')}</Step>
              <div className="ml-auto flex items-center gap-4">
                {live && !showAll && <Answered code={code} live={live} />}
                {which}
              </div>
            </div>
            {board}
          </section>
        </div>
        {dialogs}
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-1">
        <h1 className="sr-only">{room.title}</h1>
        <RoomCode code={code} size="mini" />
        <span className="ml-auto text-base font-bold text-open tabular-nums">
          <Joined code={code} />
        </span>
        <MoreMenu label={t('나가기와 다른 메뉴')}>
          {practice ? (
            <button type="button" onClick={practice.onExit}>{t('연습 끝내기')}</button>
          ) : running ? (
            <>
              <button type="button" onClick={() => navigate('/host/rooms')}>{t('잠깐 나갔다 오기')}</button>
              <button type="button" className="text-danger" onClick={() => setDialog('stop')}>{t('투표 종료하고 나가기')}</button>
            </>
          ) : (
            <>
              {!asked && !!questions?.length && (
                <button type="button" onClick={() => navigate(`/host/${code}/practice`)}>{t('가상 학생으로 연습')}</button>
              )}
              <button type="button" onClick={exit}>{t('나가기')}</button>
            </>
          )}
        </MoreMenu>
      </header>
      <div className="flex flex-1 flex-col px-4 py-3">
        {tab === 'entry' && entry}
        {tab === 'screen' && screen}
        {tab === 'run' && (
          <div className="flex flex-1 flex-col gap-2">
            {live && !showAll && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-x-3">
                  <span className="flex items-center gap-3 text-base font-semibold text-ink-soft">
                    {open && live.timer ? <TimeText timer={live.timer} className="text-3xl" /> : null}
                    {t('{1}번 문제', at + 1)}</span>
                  <span className="flex items-center gap-3">
                    <Answered code={code} live={live} />
                    {status}
                  </span>
                </div>
                {open && live.timer && <TimeBar timer={live.timer} />}
              </>
            )}
            {asked && !open && which}
            {asked ? board : status}
            {!asked && !!questions?.length && quick}
            {asked && open && which}
            {list}
            {adjust}
            {practice?.note}
          </div>
        )}
      </div>
      {/* 통계를 내려 보는 동안에도 버튼이 손에 닿게 아래에 붙여 둔다. */}
      <footer className="border-t border-line bg-surface tall:sticky tall:bottom-0">
        {tab === 'run' && (
          <div className="grid gap-1 px-4 py-2">
            {alert}
            {actions()}
          </div>
        )}
        {tab === 'entry' && !asked && (next || questions?.length === 0) && (
          <div className="px-4 py-2">{actions()}</div>
        )}
        <div role="tablist" aria-label={t('제어판')} className="grid grid-cols-3 border-t border-line pb-[env(safe-area-inset-bottom)]">
          {TABS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => {
                setTab(value);
                scrollTo(0, 0);
              }}
              className="min-h-12 border-t-4 border-transparent text-base font-bold text-ink-soft aria-selected:border-accent aria-selected:text-accent-deep"
            >
              {label}
            </button>
          ))}
        </div>
      </footer>
      {dialogs}
    </main>
  );
}

/** 학생에게 아직 보내지 않은 영어. 화면을 그릴 때마다 다시 보내지 않도록 글자로 견준다. */
function lateEnglish(live: LiveQuestion | null, current: SavedQuestion | undefined): string | null {
  const english = current && englishOf(current);
  if (!live || !english || missingEnglish(current).length > 0) return null;
  const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);
  if (!same(originalOf(live), originalOf(current))) return null;
  return live.en && same(live.en, english) ? null : JSON.stringify(english);
}

function Joined({ code }: { code: string }) {
  const joined = useJoined(code);
  return <>{t('{1}명 들어옴', joined ?? '-')}</>;
}

function Answered({ code, live }: { code: string; live: LiveQuestion }) {
  const { values, present } = useRounds(code, live);
  return (
    <p className="text-base font-semibold whitespace-nowrap text-ink-soft tabular-nums">
      <strong data-testid="answer-count" className="text-3xl text-ink">
        {values.length}
      </strong>{' '}
      / <span data-testid="present-count">{present}</span>{t('명 응답')}</p>
  );
}

/** 지금 문제의 답. 교수에게는 늘 보이고, 마감하면 정답도 표시한다. */
function LiveBoard({ room, live, correct }: { room: Room; live: LiveQuestion; correct: number | null }) {
  const { values, first, failed } = useRounds(room.code, live);
  if (failed) {
    return (
      <p role="alert" className="text-lg font-semibold text-danger">{t('응답을 받지 못하고 있습니다. 화면을 새로고침해 주세요.')}</p>
    );
  }
  return (
    <QuestionBoard
      code={room.code}
      // 강의실 화면에 무엇을 보이든 교수는 두 투표를 모두 본다.
      live={{ ...live, shown: 'both', answer: live.open ? null : correct }}
      values={values}
      first={first}
      showResult
      readOnly={false}
      view={room.settings.chart}
    />
  );
}

function Waiting({ asked }: { asked: boolean }) {
  return (
    <div className="m-auto grid w-full max-w-2xl gap-6 py-6 text-center">
      <p className="text-2xl leading-snug font-bold text-ink-soft">
        {asked ? t('다음 문제를 시작하면 여기에') : t('퀴즈를 시작하면 여기에')}
        <br />{t('답이 실시간으로 쌓입니다')}</p>
      <div aria-hidden className="grid gap-5 opacity-60">
        {[1, 2, 3, 4].map((bar) => (
          <div key={bar} className="flex items-center gap-4">
            <span className="size-10 rounded-lg bg-track" />
            <span className="h-5 flex-1 bg-track" />
          </div>
        ))}
      </div>
    </div>
  );
}
