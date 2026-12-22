import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { DEMO_CODE } from '../data/demo/sample';

export function JoinPage() {
  const [code, setCode] = useState('');
  const navigate = useNavigate();
  const ready = code.length === 4;

  function join(event: FormEvent) {
    event.preventDefault();
    if (ready) navigate(`/r/${code}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-8">
      <p className="text-lg font-bold">클래스라이브</p>

      <form onSubmit={join} className="my-auto py-10">
        <label htmlFor="code" className="block text-3xl font-bold">
          방 번호를 입력하세요
        </label>
        <p className="mt-2 text-lg text-ink-soft">교실 화면에 보이는 숫자 4자리입니다.</p>
        <input
          id="code"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
          inputMode="numeric"
          autoComplete="off"
          placeholder="0000"
          className="mt-6 h-24 w-full rounded-2xl border-2 border-line bg-surface pl-[0.3em] text-center text-6xl font-bold tracking-[0.3em] tabular-nums placeholder:text-line focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={!ready}
          className="mt-4 h-16 w-full rounded-2xl bg-accent text-xl font-bold text-white transition-colors active:bg-accent-deep disabled:bg-track disabled:text-ink-soft"
        >
          들어가기
        </button>
      </form>

      <footer className="border-t border-line pt-5 text-base text-ink-soft">
        <p>
          지금은 연습용입니다. 방 번호는 {DEMO_CODE}이고, 한 브라우저의 탭끼리만 연결됩니다.
        </p>
        <Link
          to="/host"
          className="mt-1 inline-flex min-h-12 items-center font-semibold text-accent-deep underline underline-offset-4"
        >
          선생님 화면 열기
        </Link>
      </footer>
    </main>
  );
}
