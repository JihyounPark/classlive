import type { ReactNode } from 'react';
import type { AnswerValue, ChoiceView, RoomEntry } from '../data';
import { TYPE_NAMES } from './question-types';
import { CHOICE_VIEWS } from './QuestionBoard';
import { PieList, Words } from './ResultCard';
import { roomName, type MergedQuestion } from './room-sets';
import { tallyChoices, tallyScale, type TallyRow } from './tally';
import { ViewSwitch } from './ViewSwitch';
import { t } from '../i18n';

interface Column {
  key: string;
  name: string;
  /** null이면 이 방에서는 내지 않은 문제 */
  answers: { values: AnswerValue[]; count: number } | null;
}

/** 한 문제의 결과를 방마다 나란히 견준다. 인원이 달라 막대는 비율로 그린다. */
export function CompareRooms({
  number,
  question: merged,
  rooms,
  view,
  onView,
}: {
  number: number;
  question: MergedQuestion;
  rooms: RoomEntry[];
  view: ChoiceView;
  onView: (view: ChoiceView) => void;
}) {
  const { question } = merged;
  const columns: Column[] = [
    { key: 'all', name: t('모두 합침'), answers: merged },
    ...rooms.map((room) => ({
      key: room.code,
      name: roomName(room),
      answers: merged.rooms.get(room.code) ?? null,
    })),
  ];
  const tally = (values: AnswerValue[]) =>
    question.type === 'choice' ? tallyChoices(question.options, values) : tallyScale(values).rows;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="text-base font-semibold text-ink-soft">{t('{1}번 · {2}', number, TYPE_NAMES[question.type])}</p>
        {question.type !== 'short' && (
          <ViewSwitch compact label={t('{1}번 차트 모양', number)} options={CHOICE_VIEWS} value={view} onChange={onView} />
        )}
      </div>
      <h2 className="mt-1 text-2xl leading-snug font-bold lg:text-3xl">{question.text}</h2>
      {question.type === 'short' ? (
        <Sections columns={columns} render={({ values }) => <Words values={values} hidden={[]} />} />
      ) : view === 'pie' ? (
        <Sections
          columns={columns}
          render={({ values }) => (
            <>
              {question.type === 'scale' && (
                <p className="mb-2 text-lg font-bold">{t('평균 {1}점', tallyScale(values).average?.toFixed(1) ?? '-')}</p>
              )}
              <PieList
                rows={tally(values).map((row, index) => ({
                  ...row,
                  label: question.type === 'choice' ? `${index + 1}. ${row.label}` : t('{1}점', row.label),
                }))}
                correct={question.answer}
              />
            </>
          )}
        />
      ) : (
        <Table
          columns={columns}
          labels={question.type === 'choice' ? question.options : [t('1점'), t('2점'), t('3점'), t('4점'), t('5점')]}
          notes={question.type === 'scale' ? [question.options[0], '', '', '', question.options[1]] : []}
          correct={question.answer}
          tally={tally}
          average={question.type === 'scale'}
        />
      )}
      <p className="mt-4 text-base text-ink-soft">
        {question.type === 'short'
          ? t('숨긴 답은 나오지 않습니다. 다시 투표한 문제는 마지막 투표로 비교합니다.')
          : t('방마다 인원이 달라 차트는 비율로 그립니다. 다시 투표한 문제는 마지막 투표로 비교합니다.')}
      </p>
    </>
  );
}

function Table({
  columns,
  labels,
  notes,
  correct,
  tally,
  average,
}: {
  columns: Column[];
  labels: string[];
  notes: (string | undefined)[];
  correct: number | null;
  tally: (values: AnswerValue[]) => TallyRow[];
  average: boolean;
}) {
  const tallied = columns.map((column) => ({ ...column, rows: column.answers && tally(column.answers.values) }));
  const means = columns.map(({ answers }) => {
    const mean = answers && tallyScale(answers.values).average;
    return mean === null ? '-' : t('{1}점', mean.toFixed(1));
  });
  return (
    // 방이 많으면 표만 옆으로 밀어 본다. 휴대폰에서는 보기마다 방을 위아래로 놓는다.
    <div className="mt-4 lg:overflow-x-auto">
      <table className="w-full border-collapse text-left max-lg:block">
        <thead className="max-lg:sr-only">
          <tr className="border-b border-line align-bottom">
            <td className="w-1/5 min-w-36" />
            {tallied.map(({ key, name, answers }) => (
              <th key={key} scope="col" className="min-w-36 px-3 pb-3">
                <span className="block text-lg font-bold">{name}</span>
                <span className="block text-base font-normal text-ink-soft">
                  {answers ? t('{1}명 응답', answers.count) : t('내지 않음')}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-lg:grid max-lg:gap-3">
          {average && (
            <tr className="border-b border-line max-lg:block max-lg:rounded-xl max-lg:border-2 max-lg:p-3">
              <th scope="row" className="py-3 text-lg font-bold max-lg:block max-lg:py-0">{t('평균')}</th>
              {tallied.map(({ key, name }, index) => (
                <td key={key} className="px-3 text-2xl font-bold tabular-nums max-lg:flex max-lg:justify-between max-lg:px-0 max-lg:text-xl">
                  <span className="text-base font-semibold lg:hidden">{name}</span>
                  {means[index]}
                </td>
              ))}
            </tr>
          )}
          {labels.map((label, index) => (
            <tr
              key={index}
              className="border-b border-line max-lg:block max-lg:rounded-xl max-lg:border-2 max-lg:p-3"
            >
              <th scope="row" className="py-4 pr-3 align-middle max-lg:block max-lg:py-0 max-lg:pb-2">
                <span className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-track text-lg font-bold">
                    {index + 1}
                  </span>
                  <span className="min-w-0 text-lg leading-snug font-bold">
                    {label}
                    {notes[index] && (
                      <span className="block text-base font-normal text-ink-soft">{notes[index]}</span>
                    )}
                    {index === correct && <span className="block text-base font-bold text-open">{t('✓ 정답')}</span>}
                  </span>
                </span>
              </th>
              {tallied.map(({ key, name, rows }) => {
                const row = rows?.[index];
                return (
                  <td key={key} className="px-3 py-4 max-lg:block max-lg:px-0 max-lg:py-1.5">
                    <p className="flex items-baseline gap-2 whitespace-nowrap tabular-nums">
                      <span className="mr-auto min-w-0 truncate text-base font-semibold lg:hidden">{name}</span>
                      {row ? (
                        <>
                          <strong className="text-xl lg:text-2xl">{row.percent}%</strong>
                          <span className="text-base text-ink-soft">{t('{1}명', row.count)}</span>
                        </>
                      ) : (
                        <span className="text-base text-ink-soft">{t('내지 않음')}</span>
                      )}
                    </p>
                    <div className="mt-1 h-3 bg-track lg:h-4">
                      <div className="h-full rounded-r-[4px] bg-bar" style={{ width: `${row?.percent ?? 0}%` }} />
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 방마다 한 칸씩 나란히 놓는다. */
function Sections({
  columns,
  render,
}: {
  columns: Column[];
  render: (answers: NonNullable<Column['answers']>) => ReactNode;
}) {
  return (
    <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-3.5">
      {columns.map(({ key, name, answers }) => (
        <section key={key} aria-label={name} className="rounded-2xl border-2 border-line p-4">
          <h3 className="text-lg font-bold">{name}</h3>
          <p className="mb-3 text-base text-ink-soft">{answers ? t('{1}명 응답', answers.count) : t('내지 않음')}</p>
          {answers && render(answers)}
        </section>
      ))}
    </div>
  );
}
