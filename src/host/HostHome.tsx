import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { backend } from '../data';
import { FIELD, PRIMARY, SECONDARY } from './buttons';
import { readLastRoom } from './last-room';
import { useAction } from './useAction';

export function HostHome() {
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [lastRoom] = useState(readLastRoom);
  const navigate = useNavigate();
  const { busy, error, run } = useAction();

  function create(event: FormEvent) {
    event.preventDefault();
    void run(
      async () => navigate(`/host/${await backend.createRoom(title.trim())}`),
      () => '방을 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.',
    );
  }

  function open(event: FormEvent) {
    event.preventDefault();
    navigate(`/host/${code}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 py-8">
      <div className="flex items-center justify-between">
        <p className="text-lg font-bold">클래스라이브</p>
        <button
          type="button"
          className="min-h-12 px-2 text-lg font-semibold text-ink-soft underline underline-offset-4"
          onClick={() => void backend.signOutTeacher()}
        >
          로그아웃
        </button>
      </div>

      <div className="my-auto grid gap-12 py-10">
        <form onSubmit={create}>
          <h1 className="text-3xl font-bold">새 방 만들기</h1>
          <label htmlFor="title" className="mt-5 block text-lg font-semibold">
            수업 이름
          </label>
          <input
            id="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={40}
            autoComplete="off"
            placeholder="예: 프론트엔드입문 3주차"
            className={`${FIELD} mt-2 h-14`}
          />
          <button type="submit" disabled={!title.trim() || busy} className={`${PRIMARY} mt-4 w-full`}>
            {busy ? '만드는 중' : '방 만들기'}
          </button>
          {error && (
            <p role="alert" className="mt-3 text-lg font-semibold text-danger">
              {error}
            </p>
          )}
        </form>

        <form onSubmit={open} className="border-t border-line pt-8">
          <h2 className="text-2xl font-bold">쓰던 방 다시 열기</h2>
          {lastRoom && (
            <Link
              to={`/host/${lastRoom}`}
              className={`${SECONDARY} mt-4 flex items-center justify-center`}
            >
              최근에 연 {lastRoom}번 방
            </Link>
          )}
          <div className="mt-4 flex gap-3">
            <input
              aria-label="다시 열 방 번호"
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
        </form>
      </div>
    </main>
  );
}
