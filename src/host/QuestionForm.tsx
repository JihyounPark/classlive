import { useState, type FormEvent } from 'react';
import { backend, type QuestionDraft } from '../data';
import { FIELD, PRIMARY } from './buttons';
import { useAction } from './useAction';
import { ViewSwitch } from './ViewSwitch';

const TYPES = [
  { value: 'choice', label: '객관식' },
  { value: 'scale', label: '척도 1~5' },
  { value: 'short', label: '주관식' },
] as const;

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

export function QuestionForm({ code }: { code: string }) {
  const [type, setType] = useState<QuestionDraft['type']>('choice');
  const [ends, setEnds] = useState(['전혀 아니다', '매우 그렇다']);
  const [text, setText] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const { busy, error, run } = useAction();

  // 비워 둔 보기는 빼고 낸다.
  const filled = options.map((option) => option.trim()).filter(Boolean);
  const sent = { choice: filled, scale: ends.map((end) => end.trim()), short: [] }[type];
  const ready = text.trim() !== '' && (type !== 'choice' || filled.length >= MIN_OPTIONS);

  function start(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    void run(
      () => backend.startQuestion(code, { type, text: text.trim(), options: sent }),
      () => '문제를 시작하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.',
    );
  }

  return (
    <form onSubmit={start} className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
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
          <div className="mt-4 grid gap-2">
            {options.map((option, index) => (
              <input
                key={index}
                aria-label={`보기 ${index + 1}`}
                value={option}
                onChange={(event) =>
                  setOptions(options.map((old, i) => (i === index ? event.target.value : old)))
                }
                maxLength={40}
                autoComplete="off"
                placeholder={`보기 ${index + 1}`}
                className={`${FIELD} h-12`}
              />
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
            보기는 2개 이상 쓰세요. 비워 둔 보기는 학생에게 보이지 않습니다.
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
        <p className="mt-4 text-base text-ink-soft">
          학생이 40자까지 직접 씁니다. 결과는 워드클라우드로 나타납니다.
        </p>
      )}
      <button type="submit" disabled={!ready || busy} className={`${PRIMARY} mt-4 w-full`}>
        {busy ? '시작하는 중' : '문제 시작'}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-lg font-semibold text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
