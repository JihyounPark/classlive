import type { QuestionDraft } from '../data';
import { secondsText } from '../ui/time';
import { t } from '../i18n';

/** 쓰는 대로 바뀌는 학생 화면 모양. 정답은 교수에게만 보인다고 함께 알린다. */
export function PhonePreview({ draft }: { draft: QuestionDraft }) {
  const { type, text, options, answer, seconds } = draft;
  return (
    <section aria-label={t('문제 미리보기')}>
      <h2 className="text-xl font-bold">{t('문제 미리보기')}</h2>
      <div className="mt-3 flex min-h-[26rem] flex-col rounded-[2rem] border-8 border-ink bg-page p-4">
        <p className="text-base font-semibold text-ink-soft">
          {seconds === null ? t('시간 제한 없음') : t('남은 시간 {1}', secondsText(seconds))}
        </p>
        <p className={`mt-2 text-xl leading-snug font-bold ${text ? '' : 'text-ink-soft'}`}>
          {text || t('문제를 쓰면 여기에 보입니다')}
        </p>
        {type === 'choice' && (
          <div className="mt-4 grid gap-2">
            {options.map((option, index) => (
              <p
                key={index}
                className="flex min-h-12 items-center gap-3 rounded-xl border-2 border-line bg-surface px-3 py-1 text-lg font-semibold"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-track text-base font-bold">
                  {index + 1}
                </span>
                <span className="min-w-0">
                  {option}
                  {index === answer && <span className="ml-2 font-bold whitespace-nowrap text-open">{t('✓ 정답')}</span>}
                </span>
              </p>
            ))}
          </div>
        )}
        {type === 'scale' && (
          <>
            <div className="mt-4 grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((score) => (
                <span
                  key={score}
                  className="grid h-12 place-items-center rounded-xl border-2 border-line bg-surface text-xl font-bold"
                >
                  {score}
                </span>
              ))}
            </div>
            <p className="mt-2 flex justify-between gap-3 text-base text-ink-soft">
              <span>1 {options[0]}</span>
              <span className="text-right">5 {options[1]}</span>
            </p>
          </>
        )}
        {type === 'short' && (
          <p className="mt-4 rounded-xl border-2 border-line bg-surface px-3 py-3 text-lg text-ink-soft">{t('짧게 쓰세요 (40자까지)')}</p>
        )}
        <div className="mt-auto h-4 shrink-0" />
        <p className="grid min-h-12 place-items-center rounded-xl bg-track text-lg font-bold text-ink-soft">{t('제출하기')}</p>
      </div>
      <p className="mt-3 text-base text-ink-soft">{t('쓰는 대로 바로 바뀝니다. 정답 표시는 교수 화면에만 보입니다.')}</p>
    </section>
  );
}
