import { Link } from 'react-router';
import { backend } from '../data';
import { Brand } from './Brand';
import { startTranslator } from '../data/translator';
import { LangSwitch } from '../ui/LangSwitch';
import { t } from '../i18n';

const CARD =
  'flex min-h-40 flex-col justify-center rounded-3xl px-7 py-6 transition-colors sm:min-h-56';

export function HostHome() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-6">
      <div className="flex items-center justify-between">
        <Brand />
        <div className="flex flex-wrap items-center justify-end gap-x-3">
        <LangSwitch onEnglish={startTranslator} />
        <button
          type="button"
          className="min-h-12 px-2 text-lg font-semibold text-ink-soft underline underline-offset-4"
          onClick={() => void backend.signOutTeacher()}
        >{t('로그아웃')}</button>
        </div>
      </div>
      <nav aria-label={t('홈')} className="my-auto grid gap-4 py-10 sm:grid-cols-2">
        <Link
          to="/host/questions"
          className={`${CARD} border-2 border-line bg-surface hover:bg-accent-wash`}
        >
          <span className="text-3xl font-bold">{t('문제 만들기')}</span>
          <span className="mt-2 text-lg text-ink-soft">{t('수업 전에 문제와 문제 그룹을 준비합니다.')}</span>
        </Link>
        <Link to="/host/rooms" className={`${CARD} bg-accent text-white hover:bg-accent-deep`}>
          <span className="text-3xl font-bold">{t('문제 내기')}</span>
          <span className="mt-2 text-lg">{t('준비한 문제를 골라 방을 만듭니다.')}</span>
        </Link>
        <Link
          to="/host/previous"
          className={`${CARD} min-h-28! border-2 border-line bg-surface hover:bg-accent-wash sm:col-span-2 sm:min-h-32!`}
        >
          <span className="text-2xl font-bold">{t('이전 방')}</span>
          <span className="mt-1 text-lg text-ink-soft">{t('기본틀로 분반마다 방을 새로 열고, 중간에 나간 방을 이어서 열고, 결과를 봅니다.')}</span>
        </Link>
      </nav>
    </main>
  );
}
