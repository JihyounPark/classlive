import { getLang, setLang, type Lang } from '../i18n';

const LANGS: { value: Lang; label: string }[] = [
  { value: 'ko', label: '한국어' },
  { value: 'en', label: 'English' },
];

/** 화면의 말을 고른다. 고른 말은 이 브라우저에 남는다. */
export function LangSwitch({ onEnglish, className = '' }: { onEnglish?: () => void; className?: string }) {
  const lang = getLang();
  return (
    <div role="group" aria-label="언어 / Language" className={`flex shrink-0 rounded-xl bg-track p-1 ${className}`}>
      {LANGS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={lang === value}
          onClick={() => {
            setLang(value);
            if (value === 'en') onEnglish?.();
          }}
          className={`min-h-10 rounded-lg px-3 text-base font-bold ${
            lang === value ? 'bg-surface text-ink' : 'text-ink-soft'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
