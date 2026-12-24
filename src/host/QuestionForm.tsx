import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { QuestionDraft } from '../data';
import { FIELD, PRIMARY, SECONDARY } from './buttons';
import { PhonePreview } from './PhonePreview';
import { TYPE_NAMES } from './question-types';
import { TimeSelect } from './TimeSelect';
import { useAction } from './useAction';
import { ViewSwitch } from './ViewSwitch';

const TYPES = [
  { value: 'choice', label: TYPE_NAMES.choice },
  { value: 'scale', label: '척도 1~5' },
  { value: 'short', label: TYPE_NAMES.short },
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

const SCALE_ENDS = ['전혀 아니다', '매우 그렇다'];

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
  const [ends, setEnds] = useState(question?.type === 'scale' ? question.options : SCALE_ENDS);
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

  // 비워 둔 보기는 빼고 낸다.
  const filled = options.map((option) => option.trim()).filter(Boolean);
  const sent = { choice: filled, scale: ends.map((end) => end.trim()), short: [] }[type];
  const ready = text.trim() !== '' && (type !== 'choice' || filled.length >= MIN_OPTIONS);
  // 비워 둔 보기를 빼면 번호가 당겨진다. 정답 칸을 비웠으면 정답이 없는 문제로 본다.
  const answer =
    type === 'choice' && correct !== null && options[correct]?.trim()
      ? options.slice(0, correct).filter((option) => option.trim()).length
      : null;
  const draft: QuestionDraft = {
    type,
    text: text.trim(),
    options: sent,
    answer,
    samples: type === 'short' ? splitSamples(samples) : [],
    seconds,
  };
  // 저장한 뒤 새 문제를 쓸 때는 비어 있는 것이 처음 상태다.
  const written = JSON.stringify([type, text, options, ends, correct, samples, seconds]);
  const [untouched] = useState(written);
  // 저장하는 동안에는 이미 보낸 내용이므로 버릴지 묻지 않는다.
  const dirty = !busy && (question ? written !== untouched : text.trim() !== '' || filled.length > 0);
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
        <label htmlFor="question" className="text-2xl font-bold">
          문제
        </label>
        <ViewSwitch label="문제 유형" options={TYPES} value={type} onChange={setType} />
      </div>
      <textarea
        id="question"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={120}
        rows={2}
        placeholder="학생에게 물어볼 내용을 쓰세요"
        className={`${FIELD} mt-3 resize-none py-3`}
      />
      {type === 'choice' && (
        <>
          <div className={`mt-4 grid gap-2 ${preview ? 'min-[1440px]:grid-cols-2 min-[1440px]:gap-x-5' : ''}`}>
            {options.map((option, index) => (
              <div key={index} className="flex gap-2">
                <input
                  aria-label={`보기 ${index + 1}`}
                  value={option}
                  onChange={(event) =>
                    setOptions(options.map((old, i) => (i === index ? event.target.value : old)))
                  }
                  maxLength={40}
                  autoComplete="off"
                  placeholder={`보기 ${index + 1}`}
                  className={`${FIELD} h-12 min-w-0 flex-1`}
                />
                <button
                  type="button"
                  aria-label={`${index + 1}번을 정답으로`}
                  aria-pressed={correct === index}
                  disabled={!option.trim()}
                  onClick={() => setCorrect(correct === index ? null : index)}
                  className={`h-12 shrink-0 rounded-xl border-2 px-3 text-lg font-semibold ${
                    correct === index && option.trim()
                      ? 'border-open bg-open text-white'
                      : 'border-line bg-surface text-ink-soft disabled:bg-track'
                  }`}
                >
                  ✓ 정답
                </button>
              </div>
            ))}
          </div>
          {options.length < MAX_OPTIONS && (
            <button
              type="button"
              className="mt-1 min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4"
              onClick={() => setOptions([...options, ''])}
            >
              보기 추가
            </button>
          )}
          <p className="mt-2 text-base text-ink-soft">
            보기는 2개 이상 쓰세요. 비워 둔 보기는 학생에게 보이지 않습니다. 정답은 고르지 않아도
            되며, 답변을 마감하고 “정답 표시”를 체크해야 학생에게 보입니다.
          </p>
        </>
      )}
      {type === 'scale' && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {['1점의 뜻', '5점의 뜻'].map((label, index) => (
            <label key={label} className="text-base font-semibold text-ink-soft">
              {label}
              <input
                value={ends[index]}
                onChange={(event) =>
                  setEnds(ends.map((old, i) => (i === index ? event.target.value : old)))
                }
                maxLength={20}
                autoComplete="off"
                className={`${FIELD} mt-1 h-12 text-ink`}
              />
            </label>
          ))}
        </div>
      )}
      {type === 'short' && (
        <div className="mt-4">
          <p className="text-base text-ink-soft">
            학생이 40자까지 직접 씁니다. 결과는 워드클라우드로 나타납니다.
          </p>
          <label htmlFor="samples" className="mt-4 block text-base font-semibold text-ink-soft">
            연습용 예상 답 (선택)
          </label>
          <input
            id="samples"
            value={samples}
            onChange={(event) => setSamples(event.target.value)}
            maxLength={400}
            autoComplete="off"
            placeholder="예: 재미있어요, 어려워요, 신기해요"
            className={`${FIELD} mt-1 h-12`}
          />
          <p className="mt-2 text-base text-ink-soft">
            쉼표로 나눠 쓰면 연습할 때 가상 학생이 이 답을 씁니다. 학생에게는 보이지 않습니다.
          </p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <label htmlFor="seconds" className="text-lg font-bold">
          풀이 시간
        </label>
        <TimeSelect id="seconds" value={seconds} onChange={setSeconds} />
        <span className="text-base text-ink-soft">시간이 끝나면 저절로 마감됩니다.</span>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="submit" disabled={!ready || busy} className={`${PRIMARY} flex-1 basis-44`}>
          {busy ? '저장하는 중' : question ? '고친 내용 저장' : '목록에 저장'}
        </button>
        {onStart && !question && (
          <button
            type="button"
            className={`${SECONDARY} max-sm:flex-1 max-sm:basis-52`}
            disabled={!ready || busy}
            onClick={() => send(onStart)}
          >
            저장하고 바로 시작
          </button>
        )}
        {onCancel && (
          <button type="button" className={SECONDARY} disabled={busy} onClick={onCancel}>
            {question ? '취소' : '닫기'}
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
      <PhonePreview draft={draft} />
    </div>
  );
}
