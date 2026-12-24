import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { isRoomCode } from '../data';
import { AppName } from '../ui/AppName';
import { LangSwitch } from '../ui/LangSwitch';
import { t } from '../i18n';

export function JoinPage() {
  const [code, setCode] = useState('');
  const navigate = useNavigate();
  const ready = isRoomCode(code);

  function join(event: FormEvent) {
    event.preventDefault();
    if (ready) navigate(`/r/${code}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-8">
      <div className="flex items-center justify-between gap-4">
        <AppName />
        <LangSwitch />
      </div>

      <form onSubmit={join} className="my-auto py-10">
        <label htmlFor="code" className="block text-3xl font-bold">{t('방 번호를 입력하세요')}</label>
        <p className="mt-2 text-lg text-ink-soft">{t('교실 화면에 보이는 숫자 6자리입니다.')}</p>
        <input
          id="code"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="off"
          placeholder="000000"
          className="mt-6 h-24 w-full rounded-2xl border-2 border-line bg-surface pl-[0.15em] text-center text-5xl font-bold tracking-[0.15em] tabular-nums placeholder:text-line focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={!ready}
          className="mt-4 h-16 w-full rounded-2xl bg-accent text-xl font-bold text-white transition-colors active:bg-accent-deep disabled:bg-track disabled:text-ink-soft"
        >{t('들어가기')}</button>
      </form>

      <footer className="border-t border-line pt-5 text-base text-ink-soft">
        <p>{t('로그인 없이 참여하며, 이름과 연락처를 받지 않습니다.')}</p>
        <p className="mt-1">{t('참여 표시와 낸 답은 선생님이 삭제할 때까지 보관됩니다.')}</p>
        <Link
          to="/host"
          className="mt-1 inline-flex min-h-12 items-center font-semibold text-accent-deep underline underline-offset-4"
        >{t('선생님 화면 열기')}</Link>
        <a
          href="./licenses.txt"
          className="ml-6 inline-flex min-h-12 items-center underline underline-offset-4"
        >{t('오픈소스 라이선스')}</a>
      </footer>
    </main>
  );
}
