import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { QuestionDraft } from '../data';
import { FIELD, PRIMARY, SECONDARY } from './buttons';
import { PhonePreview } from './PhonePreview';
import { TYPE_NAMES } from './question-types';
import { TimeSelect } from './TimeSelect';
import { useAction } from './useAction';
import { ViewSwitch } from './ViewSwitch';
import { isKorean, originalOf, splitEdit } from '../data/english';
import { getLang, t } from '../i18n';

const TYPES = [
  { value: 'choice', get label() { return TYPE_NAMES.choice; } },
  { value: 'scale', get label() { return t('척도 1~5'); } },
  { value: 'short', get label() { return TYPE_NAMES.short; } },
] as const;

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

const MAX_SAMPLES = 30;

/** 쉼표나 줄바꿈으로 나눈 예상 답. 학생이 쓸 수 있는 40자를 넘지 않게 한다. */
const splitSamples = (text: string) =>
  text
    .split(/[,\n]/)
    .map((sample) => sample.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, MAX_SAMPLES);

const scaleEnds = () => [t('전혀 아니다'), t('매우 그렇다')];

/** question이 있으면 고치고, 없으면 새로 만든다. 새로 만들 때는 저장한 뒤 입력란을 비운다. */
export function QuestionForm({
  question,
  onSave,
  onCancel,
  onStart,
  onDirty,
  preview = false,
  extra,
}: {
  question?: QuestionDraft;
  onSave: (draft: QuestionDraft) => Promise<void>;
  onCancel?: () => void;
  /** 저장하고 바로 시작한다. 방 안에서만 쓴다. */
  onStart?: (draft: QuestionDraft) => Promise<void>;
  /** 저장하지 않은 내용이 있는지 알린다. */
  onDirty?: (dirty: boolean) => void;
  /** 옆에 학생 화면 모양을 함께 보인다. */
  preview?: boolean;
  /** 버튼 줄 끝에 더 놓을 것 */
  extra?: ReactNode;
}) {
  const [type, setType] = useState<QuestionDraft['type']>(question?.type ?? 'choice');
  const [ends, setEnds] = useState(question?.type === 'scale' ? question.options : scaleEnds());
  const [text, setText] = useState(question?.text ?? '');
  const [options, setOptions] = useState(() => {
    const saved = question?.type === 'choice' ? question.options : [];
    return [...saved, ...Array<string>(Math.max(0, 4 - saved.length)).fill('')];
  });
  /** 정답 보기의 입력란 번호 */
  const [correct, setCorrect] = useState(question?.answer ?? null);
  const [samples, setSamples] = useState(question?.samples.join(', ') ?? '');
  const [seconds, setSeconds] = useState(question?.seconds ?? null);
  const { busy, error, run } = useAction();

  // 쓰는 도중 다른 창에서 말을 바꿔도 처음 연 말로 끝까지 나눈다.
  const [english] = useState(() => getLang() === 'en');
  // 영어로 고치는 문제는 칸마다 원문과 고치기 전의 영어를 기억해 두었다가, 저장할 때 다시 나눈다.
  const [source] = useState(() => question && { shown: question, origin: originalOf(question), saved: question.english ?? [] });
  const translated = source?.shown.original !== undefined;
  const same = source?.shown.type === type;
  const split = (now: string, index: number) =>
    english && same
      ? splitEdit(now, source.shown.options[index], source.origin.options[index])
      : { from: now };
  /** 영어로 고치는 칸 아래에 보일 원문 */
  const korean = (origin: string | undefined) =>
    translated && origin && isKorean(origin) ? (
      <p lang="ko" className="mt-1 text-base text-ink-soft">
        {t('한국어: {1}', origin)}
      </p>
    ) : null;

  // 비워 둔 보기는 빼고 낸다.
  const filled = options.map((option) => option.trim()).filter(Boolean);
  const sent = { choice: filled, scale: ends.map((end) => end.trim()), short: [] }[type];
  const ready = text.trim() !== '' && (type !== 'choice' || filled.length >= MIN_OPTIONS);
  // 비워 둔 보기를 빼면 번호가 당겨진다. 정답 칸을 비웠으면 정답이 없는 문제로 본다.
  const answer =
    type === 'choice' && correct !== null && options[correct]?.trim()
      ? options.slice(0, correct).filter((option) => option.trim()).length
      : null;
  /** 지금 화면에 쓴 그대로. 미리보기에 쓴다. */
  const written: QuestionDraft = {
    type,
    text: text.trim(),
    options: sent,
    answer,
    samples: type === 'short' ? splitSamples(samples) : [],
    seconds,
  };
  const splitText =
    english && source ? splitEdit(written.text, source.shown.text, source.origin.text) : { from: written.text };
  const splitOptions = { choice: options, scale: ends, short: [] }[type]
    .map((option, index) => ({ now: option.trim(), index }))
    .filter(({ now }) => now || type === 'scale')
    .map(({ now, index }) => split(now, index));
  const edits = [splitText, ...splitOptions].flatMap((edit) => edit.english ?? []);
  /** 저장할 문제. 원문과 영어를 나눠 담는다. */
  const draft: QuestionDraft = {
    ...written,
    text: splitText.from,
    options: splitOptions.map(({ from }) => from),
    english: [...edits, ...(source?.saved ?? []).filter(({ from }) => !edits.some((edit) => edit.from === from))],
  };
  const kept = new Set([draft.text, ...draft.options]);
  /** 원문을 바꿔서 쓸 수 없게 된, 직접 고친 영어 */
  const lost = (source?.saved ?? []).filter(({ from, edited }) => edited && !kept.has(from));
  // 저장한 뒤 새 문제를 쓸 때는 비어 있는 것이 처음 상태다.
  const snapshot = JSON.stringify([type, text, options, ends, correct, samples, seconds]);
  const [untouched] = useState(snapshot);
  // 저장하는 동안에는 이미 보낸 내용이므로 버릴지 묻지 않는다.
  const dirty = !busy && (question ? snapshot !== untouched : text.trim() !== '' || filled.length > 0);
  useEffect(() => {
    onDirty?.(dirty);
    return () => onDirty?.(false);
    // 알리는 함수는 그릴 때마다 새로 만들어지므로 지켜보지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty]);

  function clear() {
    setText('');
    setOptions(['', '', '', '']);
    setCorrect(null);
    setSamples('');
  }

  const send = (action: (draft: QuestionDraft) => Promise<void>) =>
    void run(async () => {
      await action(draft);
      if (!question) clear();
    });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (ready) send(onSave);
  }

  const form = (
    <form onSubmit={submit} className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
      {/* 저장하는 동안 쓴 글은 저장이 끝날 때 지워지므로 입력을 막는다. */}
      <fieldset disabled={busy} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="question" className="text-2xl font-bold">{t('문제##one')}</label>
        <ViewSwitch label={t('문제 유형')} options={TYPES} value={type} onChange={setType} />
      </div>
      <textarea
        id="question"
        value={text}
        onChange={(event) => setText(event.target.value)}
        // 영어로 옮기면 한국어보다 길어진다.
        maxLength={english ? 300 : 120}
        rows={2}
        placeholder={t('학생에게 물어볼 내용을 쓰세요')}
        className={`${FIELD} mt-3 resize-none py-3`}
      />
      {korean(source?.origin.text)}
      {type === 'choice' && (
        <>
          <div className={`mt-4 grid gap-2 ${preview ? 'min-[1440px]:grid-cols-2 min-[1440px]:gap-x-5' : ''}`}>
            {options.map((option, index) => (
              <div key={index}>
              <div className="flex gap-2">
                <input
                  aria-label={t('보기 {1}', index + 1)}
                  value={option}
                  onChange={(event) =>
                    setOptions(options.map((old, i) => (i === index ? event.target.value : old)))
                  }
                  maxLength={english ? 100 : 40}
                  autoComplete="off"
                  placeholder={t('보기 {1}', index + 1)}
                  className={`${FIELD} h-12 min-w-0 flex-1`}
                />
                <button
                  type="button"
                  aria-label={t('{1}번을 정답으로', index + 1)}
                  aria-pressed={correct === index}
                  disabled={!option.trim()}
                  onClick={() => setCorrect(correct === index ? null : index)}
                  className={`h-12 shrink-0 rounded-xl border-2 px-3 text-lg font-semibold ${
                    correct === index && option.trim()
                      ? 'border-open bg-open text-white'
                      : 'border-line bg-surface text-ink-soft disabled:bg-track'
                  }`}
                >{t('✓ 정답')}</button>
              </div>
              {same && korean(source?.origin.options[index])}
              </div>
            ))}
          </div>
          {options.length < MAX_OPTIONS && (
            <button
              type="button"
              className="mt-1 min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4"
              onClick={() => setOptions([...options, ''])}
            >{t('보기 추가')}</button>
          )}
          <p className="mt-2 text-base text-ink-soft">{t('보기는 2개 이상 쓰세요. 비워 둔 보기는 학생에게 보이지 않습니다. 정답은 고르지 않아도 되며, 답변을 마감하고 “정답 표시”를 체크해야 학생에게 보입니다.')}</p>
        </>
      )}
      {type === 'scale' && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {[t('1점의 뜻'), t('5점의 뜻')].map((label, index) => (
            <label key={label} className="text-base font-semibold text-ink-soft">
              {label}
              <input
                value={ends[index]}
                onChange={(event) =>
                  setEnds(ends.map((old, i) => (i === index ? event.target.value : old)))
                }
                maxLength={english ? 40 : 20}
                autoComplete="off"
                className={`${FIELD} mt-1 h-12 text-ink`}
              />
              {same && korean(source?.origin.options[index])}
            </label>
          ))}
        </div>
      )}
      {type === 'short' && (
        <div className="mt-4">
          <p className="text-base text-ink-soft">{t('학생이 40자까지 직접 씁니다. 결과는 워드클라우드로 나타납니다.')}</p>
          <label htmlFor="samples" className="mt-4 block text-base font-semibold text-ink-soft">{t('연습용 예상 답 (선택)')}</label>
          <input
            id="samples"
            value={samples}
            onChange={(event) => setSamples(event.target.value)}
            maxLength={400}
            autoComplete="off"
            placeholder={t('예: 재미있어요, 어려워요, 신기해요')}
            className={`${FIELD} mt-1 h-12`}
          />
          <p className="mt-2 text-base text-ink-soft">{t('쉼표로 나눠 쓰면 연습할 때 가상 학생이 이 답을 씁니다. 학생에게는 보이지 않습니다.')}</p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <label htmlFor="seconds" className="text-lg font-bold">{t('풀이 시간')}</label>
        <TimeSelect id="seconds" value={seconds} onChange={setSeconds} />
        <span className="text-base text-ink-soft">{t('시간이 끝나면 저절로 마감됩니다.')}</span>
      </div>
      {translated && (
        <p className="mt-4 rounded-xl bg-accent-wash px-4 py-3 text-base text-accent-deep">{t('영어는 자동 번역입니다. 여기서 고치면 영어만 따로 저장되고 한국어 원문은 바뀌지 않습니다. 보기를 지우거나 더하면 한국어에서도 함께 바뀝니다.')}</p>
      )}
      {!english && lost.length > 0 && (
        <p role="status" className="mt-4 rounded-xl bg-accent-wash px-4 py-3 text-base text-accent-deep">{t('한국어를 바꾼 부분은 영어를 새로 번역합니다. 직접 고쳐 둔 영어: {1}', lost.map(({ to }) => `“${to}”`).join(', '))}</p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="submit" disabled={!ready || busy} className={`${PRIMARY} flex-1 basis-44`}>
          {busy ? t('저장하는 중') : question ? t('고친 내용 저장') : t('목록에 저장')}
        </button>
        {onStart && !question && (
          <button
            type="button"
            className={`${SECONDARY} max-sm:flex-1 max-sm:basis-52`}
            disabled={!ready || busy}
            onClick={() => send(onStart)}
          >{t('저장하고 바로 시작')}</button>
        )}
        {onCancel && (
          <button type="button" className={SECONDARY} disabled={busy} onClick={onCancel}>
            {question ? t('취소') : t('닫기')}
          </button>
        )}
        {extra}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-lg font-semibold text-danger">
          {error}
        </p>
      )}
      </fieldset>
    </form>
  );

  if (!preview) return form;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_clamp(16rem,22vw,21rem)] items-start gap-6">
      {form}
      <PhonePreview draft={written} />
    </div>
  );
}
