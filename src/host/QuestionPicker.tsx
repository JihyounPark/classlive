import { Link } from 'react-router';
import type { Library } from '../data';
import { SECONDARY } from './buttons';
import { OrderedQuestions } from './OrderedQuestions';
import { droppedQuestions, pickedQuestions, setOrder, toggleGroup, toggleQuestion, type Picks } from './pick';
import { TYPE_NAMES } from './question-types';

const ROW =
  'flex min-h-14 items-center gap-3 rounded-xl border-2 border-line bg-surface px-4 py-2 has-checked:border-accent has-checked:bg-accent-wash';
const BOX = 'size-6 shrink-0 accent-accent';

/** 만들어 둔 그룹과 문제에서 고른다. 공유 화면일 수 있어 문제 내용은 펼쳐야 보인다. */
export function QuestionPicker({
  library,
  picks,
  onChange,
}: {
  library: Library;
  picks: Picks;
  onChange: (picks: Picks) => void;
}) {
  const { questions, groups } = library;
  const picked = pickedQuestions(library, picks);
  if (questions.length === 0) {
    return (
      <div>
        <p className="text-lg text-ink-soft">아직 만들어 둔 문제가 없습니다.</p>
        <Link to="/host/questions" className={`${SECONDARY} mt-3 inline-flex items-center`}>
          문제 만들러 가기
        </Link>
      </div>
    );
  }
  return (
    <div className="grid gap-3">
      {groups.map((group) => (
        <label key={group.id} className={ROW}>
          <input
            type="checkbox"
            className={BOX}
            disabled={group.questionIds.length === 0}
            checked={picks.groups.includes(group.id)}
            onChange={() => onChange(toggleGroup(library, picks, group))}
          />
          <span className="min-w-0 flex-1 text-xl font-bold">{group.title}</span>
          <span className="shrink-0 text-base text-ink-soft">문제 {group.questionIds.length}개</span>
        </label>
      ))}
      <details>
        <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold text-accent-deep">
          문제 하나씩 고르기 ({questions.length}개)
        </summary>
        <p className="mb-3 text-base text-ink-soft">
          문제 내용이 보입니다. 화면을 공유하기 전에 골라 주세요.
        </p>
        <div className="grid gap-2">
          {questions.map((question) => (
            <label key={question.id} className={ROW}>
              <input
                type="checkbox"
                className={BOX}
                checked={picks.ids.includes(question.id)}
                onChange={() => onChange(toggleQuestion(picks, question.id))}
              />
              <span className="min-w-0 flex-1 text-lg font-semibold">{question.text}</span>
              <span className="shrink-0 text-base text-ink-soft">{TYPE_NAMES[question.type]}</span>
            </label>
          ))}
        </div>
      </details>
      {(picked.length > 0 || picks.groups.length > 0) && (
        <details>
          <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold text-accent-deep">
            고른 문제 빼기, 순서 바꾸기 ({picked.length}개)
          </summary>
          <p className="mb-3 text-base text-ink-soft">
            이 방에만 적용됩니다. 저장해 둔 그룹은 바뀌지 않습니다.
          </p>
          <OrderedQuestions
            label="고른 문제"
            restLabel="그룹에서 뺀 문제"
            chosen={picked}
            rest={droppedQuestions(library, picks)}
            onChange={(ids) => onChange(setOrder(picks, ids))}
          />
        </details>
      )}
    </div>
  );
}
