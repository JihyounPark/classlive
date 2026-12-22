import { useState, type FormEvent } from 'react';
import { backend } from '../data';
import { FIELD, PRIMARY } from './buttons';
import { useAction } from './useAction';

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

export function QuestionForm({ code }: { code: string }) {
  const [text, setText] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const { busy, error, run } = useAction();

  // 비워 둔 보기는 빼고 낸다.
  const filled = options.map((option) => option.trim()).filter(Boolean);
  const ready = text.trim() !== '' && filled.length >= MIN_OPTIONS;

  function start(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    void run(
      () => backend.startQuestion(code, { type: 'choice', text: text.trim(), options: filled }),
      () => '문제를 시작하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.',
    );
  }

  return (
    <form onSubmit={start} className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
      <label htmlFor="question" className="block text-2xl font-bold">
        객관식 문제
      </label>
      <textarea
        id="question"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={120}
        rows={2}
        placeholder="학생에게 물어볼 내용을 쓰세요"
        className={`${FIELD} mt-3 resize-none py-3`}
      />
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
