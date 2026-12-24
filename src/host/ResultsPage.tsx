import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useLibrary, useResults } from '../data/hooks';
import { Message } from '../ui/Message';
import { CARD, SECONDARY } from './buttons';
import { CompareRooms } from './CompareRooms';
import { CHOICE_VIEWS } from './QuestionBoard';
import { TYPE_NAMES } from './question-types';
import { ResultCard } from './ResultCard';
import { findSet, groupRooms, mergeResults, openedText, participants, roomName, type RoomResults } from './room-sets';
import { useQuestionViews } from './useQuestionViews';
import { ViewSwitch } from './ViewSwitch';
import { t } from '../i18n';

const WAYS = [
  { value: 'room', get label() { return t('방별로 보기'); } },
  { value: 'question', get label() { return t('문제별로 보기'); } },
] as const;
const ALL = 'all';

/** 방을 열지 않고 결과만 본다. 주소에 room이 있으면 그 방만, 없으면 기본틀로 연 방을 모두 합치거나 견준다. */
export function ResultsPage({ code }: { code: string }) {
  const { library, failed: listFailed } = useLibrary();
  const set = findSet(library ? groupRooms(library.rooms) : [], code);
  // 분반 순서대로 보이게 먼저 연 방부터 놓는다.
  const inSet = [...(set?.rooms ?? [])].reverse();
  const [params] = useSearchParams();
  const single = inSet.find((room) => room.code === params.get('room'));
  const rooms = single ? [single] : inSet;
  const { results, failed } = useResults(rooms.map((room) => room.code));
  const [way, setWay] = useState<'room' | 'question'>('room');
  const [picked, setPicked] = useState<string | null>(null);
  const [pickedRoom, setPickedRoom] = useState(ALL);
  const { viewOf, setView, setAll } = useQuestionViews();

  if (listFailed || failed) return <Message title={t('결과를 읽지 못했습니다. 화면을 새로고침해 주세요.')} />;
  if (!library || (set && !results)) return <Message title={t('결과를 읽는 중')} />;
  if (!set) {
    return (
      <Message title={t('없는 기본틀입니다')}>
        <Link to="/host/previous" className={`${SECONDARY} flex items-center`}>{t('이전 방으로')}</Link>
      </Message>
    );
  }

  const all: RoomResults[] = rooms.map((room) => ({ room, results: results!.get(room.code) ?? [] }));
  const merged = mergeResults(all);
  const total = all.reduce((sum, one) => sum + participants(one), 0);
  const chosen = single ? all[0] : all.find(({ room }) => room.code === pickedRoom);
  const question = merged.find(({ key }) => key === picked) ?? merged[0];
  const cards = chosen
    ? mergeResults([chosen]).map((entry) => ({
        ...entry,
        number: chosen.results.find((result) => result.question.id === entry.question.id)!.position + 1,
      }))
    : merged.map((entry, index) => ({ ...entry, number: index + 1 }));

  const charts = cards.filter(({ question }) => question.type !== 'short').map(({ key }) => viewOf(key));

  const list = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 className="text-2xl font-bold">
          {chosen ? roomName(chosen.room) : t('모두 합침')}{' '}
          <span className="ml-1 text-lg font-semibold text-ink-soft">
            {chosen ? t('{1}명 참여', participants(chosen)) : t('방 {1}개 · {2}명 참여', rooms.length, total)}
          </span>
        </h2>
        {charts.length > 1 && (
          <div className="flex items-center gap-3 text-base font-semibold text-ink-soft">{t('차트 한꺼번에')}<ViewSwitch
              compact
              label={t('모든 문제의 차트 모양')}
              options={CHOICE_VIEWS}
              value={charts.every((view) => view === charts[0]) ? charts[0]! : null}
              onChange={setAll}
            />
          </div>
        )}
      </div>
      {cards.length > 0 ? (
        <ol
          aria-label={t('문제별 결과')}
          className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-3.5"
        >
          {cards.map(({ key, question, number, values, count }) => (
            <ResultCard
              key={key}
              question={question}
              number={number}
              values={values}
              count={count}
              hidden={[]}
              view={viewOf(key)}
              onView={(view) => setView(key, view)}
            />
          ))}
        </ol>
      ) : (
        <Empty />
      )}
    </>
  );

  const byRoom = (
    <Split
      label={t('연 방')}
      title={t('연 방 {1}개', rooms.length)}
      value={chosen?.room.code ?? ALL}
      onChange={setPickedRoom}
      items={[
        { value: ALL, title: t('모두 합침'), note: t('{1}명 참여 · 방 {2}개', total, rooms.length) },
        ...all.map((one) => ({
          value: one.room.code,
          title: roomName(one.room),
          note: t('{1}명 참여{2}', participants(one), one.room.name ? ` · ${openedText(one.room)}` : ''),
        })),
      ]}
    >
      {list}
    </Split>
  );

  const byQuestion = question ? (
    <Split
      label={t('문제')}
      title={t('문제 {1}개', merged.length)}
      value={question.key}
      onChange={setPicked}
      items={merged.map((entry, index) => ({
        value: entry.key,
        title: `${index + 1}. ${entry.question.text}`,
        note: TYPE_NAMES[entry.question.type],
      }))}
    >
      <CompareRooms
        number={merged.indexOf(question) + 1}
        question={question}
        rooms={rooms}
        view={viewOf(question.key)}
        onView={(view) => setView(question.key, view)}
      />
    </Split>
  ) : (
    <section className={CARD}>
      <Empty />
    </section>
  );

  return (
    <div className="min-h-dvh">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-surface px-5 py-2.5 md:px-7">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
          <Link to={`/host/previous/${set.id}`} className={`${SECONDARY} flex min-h-12! items-center px-4! text-lg!`}>{t('나가기')}</Link>
          <h1 className="min-w-0 text-xl font-bold">{t('{1} {2}결과', set.title, single && `· ${roomName(single)} `)}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-md:w-full max-md:[&>div]:w-full">
          <p className="text-base text-ink-soft">{t('방은 열리지 않습니다. 이 화면은 교수님만 봅니다.')}</p>
          {!single && <ViewSwitch compact label={t('결과 보는 방법')} options={WAYS} value={way} onChange={setWay} />}
        </div>
      </header>
      <main className="mx-auto max-w-[110rem] px-5 py-4 md:px-7 md:py-5">
        {single ? <section className={`${CARD} lg:p-6`}>{list}</section> : way === 'room' ? byRoom : byQuestion}
      </main>
    </div>
  );
}

const Empty = () => <p className="mt-4 text-lg text-ink-soft">{t('아직 낸 문제가 없어 보여 줄 결과가 없습니다.')}</p>;

/** 왼쪽에서 고르고 오른쪽에서 본다. 휴대폰에서는 고르는 목록을 한 줄로 줄인다. */
function Split({
  label,
  title,
  items,
  value,
  onChange,
  children,
}: {
  label: string;
  title: string;
  items: { value: string; title: string; note: string }[];
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[clamp(16rem,21vw,22rem)_minmax(0,1fr)]">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-14 w-full rounded-xl border-2 border-line bg-surface px-4 text-lg font-bold lg:hidden"
      >
        {items.map((item) => (
          <option key={item.value} value={item.value}>
            {item.title}
          </option>
        ))}
      </select>
      <nav aria-label={label} className={`${CARD} max-lg:hidden`}>
        <h2 className="mb-3 text-xl font-bold">{title}</h2>
        <ul className="grid grid-cols-1 gap-2.5">
          {items.map((item) => (
            <li key={item.value}>
              <button
                type="button"
                aria-pressed={item.value === value}
                onClick={() => onChange(item.value)}
                className="w-full rounded-xl border-2 border-line px-4 py-2.5 text-left hover:bg-accent-wash aria-pressed:border-accent aria-pressed:bg-accent-wash"
              >
                <span className="block text-lg leading-snug font-bold">{item.title}</span>
                <span className="block text-base text-ink-soft">{item.note}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <section className={`${CARD} lg:p-6`}>{children}</section>
    </div>
  );
}
