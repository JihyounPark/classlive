import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { backend } from '../data';
import { useLibrary } from '../data/hooks';
import { Brand } from './Brand';
import { FIELD, PRIMARY, SECONDARY } from './buttons';
import { forgetLastRoom, readLastRoom } from './last-room';
import { pickedQuestions, type Picks } from './pick';
import { QuestionPicker } from './QuestionPicker';
import { useAction } from './useAction';

const SHOWN_ROOMS = 8;
const day = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' });

/** 문제 내기: 만들어 둔 문제를 골라 방을 만들거나, 쓰던 방을 다시 연다. */
export function RoomsPage() {
  const { library, failed } = useLibrary();
  const [title, setTitle] = useState('');
  const [picks, setPicks] = useState<Picks>([]);
  const [code, setCode] = useState('');
  const [showAll, setShowAll] = useState(false);
  const navigate = useNavigate();
  const { busy, error, run } = useAction();

  useEffect(() => {
    const last = readLastRoom();
    if (last) backend.rememberRoom(last).then(forgetLastRoom, () => {});
  }, []);

  const picked = library ? pickedQuestions(library, picks) : [];
  // 이름을 쓰지 않으면 처음 고른 그룹의 이름을 쓴다.
  const groupTitle = picks
    .map((id) => library?.groups.find((group) => group.id === id)?.title)
    .find(Boolean);
  const name = title.trim() || groupTitle || '';
  const rooms = library?.rooms ?? [];

  function create(event: FormEvent) {
    event.preventDefault();
    void run(
      async () => navigate(`/host/${await backend.createRoom(name, picked)}`),
      () => '방을 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.',
    );
  }

  function open(event: FormEvent) {
    event.preventDefault();
    navigate(`/host/${code}`);
  }

  return (
    <main className="mx-auto min-h-dvh max-w-6xl px-5 py-6">
      <Brand />
      <h1 className="mt-4 text-3xl font-bold">문제 내기</h1>
      {failed && (
        <p role="alert" className="mt-2 text-lg font-semibold text-danger">
          만들어 둔 문제와 방을 읽지 못했습니다. 화면을 새로고침해 주세요.
        </p>
      )}
      <div className="mt-6 grid items-start gap-10 lg:grid-cols-2">
        <form onSubmit={create} className="min-w-0 rounded-3xl border border-line bg-surface p-5 sm:p-8">
          <h2 className="text-2xl font-bold">방 만들기</h2>
          <fieldset className="mt-5 min-w-0" disabled={busy}>
            <legend className="mb-3 text-lg font-semibold">낼 문제</legend>
            {library && <QuestionPicker library={library} picks={picks} onChange={setPicks} />}
            {!library && !failed && <p className="text-lg text-ink-soft">불러오는 중</p>}
          </fieldset>
          <label htmlFor="title" className="mt-6 block text-lg font-semibold">
            방 이름
          </label>
          <input
            id="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={40}
            autoComplete="off"
            placeholder={groupTitle ?? '예: 프론트엔드입문 3주차'}
            className={`${FIELD} mt-2 h-14`}
          />
          <p className="mt-2 text-base text-ink-soft">학생 화면에도 보이는 이름입니다.</p>
          <button type="submit" disabled={!name || busy} className={`${PRIMARY} mt-4 w-full`}>
            {busy ? '만드는 중' : picked.length ? `문제 ${picked.length}개로 방 만들기` : '방 만들기'}
          </button>
          {error && (
            <p role="alert" className="mt-3 text-lg font-semibold text-danger">
              {error}
            </p>
          )}
        </form>

        <section className="min-w-0">
          <h2 className="text-2xl font-bold">쓰던 방 다시 열기</h2>
          {library && rooms.length === 0 && (
            <p className="mt-3 text-lg text-ink-soft">방을 만들면 여기에 이름과 번호가 나타납니다.</p>
          )}
          <ul className="mt-4 grid gap-2">
            {(showAll ? rooms : rooms.slice(0, SHOWN_ROOMS)).map((room) => (
              <li key={room.code}>
                <Link
                  to={`/host/${room.code}`}
                  className="flex min-h-14 items-center justify-between gap-4 rounded-xl border-2 border-line bg-surface px-4 py-2 hover:bg-accent-wash"
                >
                  <span className="min-w-0 text-xl font-bold">
                    {room.title || '이름 없는 방'}({room.code})
                  </span>
                  <span className="shrink-0 text-base text-ink-soft">{day.format(room.openedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {!showAll && rooms.length > SHOWN_ROOMS && (
            <button
              type="button"
              className={`${SECONDARY} mt-3 w-full`}
              onClick={() => setShowAll(true)}
            >
              모두 보기 ({rooms.length}개)
            </button>
          )}
          <form onSubmit={open} className="mt-8 border-t border-line pt-5">
            <label htmlFor="code" className="text-lg font-semibold">
              목록에 없는 방은 번호로 열기
            </label>
            <div className="mt-2 flex gap-3">
              <input
                id="code"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
                inputMode="numeric"
                autoComplete="off"
                placeholder="방 번호 4자리"
                className={`${FIELD} h-14 min-w-0 flex-1`}
              />
              <button type="submit" disabled={code.length !== 4} className={`${SECONDARY} shrink-0`}>
                열기
              </button>
            </div>
            <p className="mt-2 text-base text-ink-soft">한 번 열면 다음부터 위 목록에 나타납니다.</p>
          </form>
        </section>
      </div>
    </main>
  );
}
