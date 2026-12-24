import { answersId, type LiveQuestion, type Room, type SavedQuestion } from '../data';
import { useAnswers, useHiddenWords } from '../data/hooks';
import { ResultCard } from './ResultCard';
import { t } from '../i18n';

/** 낸 문제의 결과를 바둑판처럼 모아 본다. 하나를 누르면 그 결과가 강의실 화면에 뜬다. */
export function AllResults({
  room,
  live,
  questions,
  disabled,
  onPick,
}: {
  room: Room;
  live: LiveQuestion | null;
  questions: SavedQuestion[];
  disabled: boolean;
  onPick: (question: SavedQuestion) => void;
}) {
  return (
    <>
      <p className="text-base text-ink-soft">
        {live?.open
          ? t('투표를 마감하면 문제를 눌러 강의실 화면에 띄울 수 있습니다.')
          : t('문제를 누르면 그 결과가 강의실 화면에 나타납니다.')}
      </p>
      <ol
        aria-label={t('문제별 결과')}
        className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3 lg:grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]"
      >
        {questions.map(
          (question, index) =>
            question.asked && (
              <Card
                key={question.id}
                room={room}
                question={question}
                number={index + 1}
                shown={question.id === live?.baseId && !live.open && !live.qr && live.showResult}
                disabled={disabled}
                onPick={() => onPick(question)}
              />
            ),
        )}
      </ol>
    </>
  );
}

function Card({
  room,
  question,
  ...rest
}: {
  room: Room;
  question: SavedQuestion;
  number: number;
  shown: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  // 다시 투표했으면 마지막 결과를 보이고, 처음 결과와의 비교는 하나씩 볼 때 보인다.
  const place = answersId(question.id, question.revoted ? 2 : 1);
  const { values, failed } = useAnswers(room.code, place);
  const { hidden, failed: hiddenFailed } = useHiddenWords(room.code, place);
  return (
    <ResultCard
      {...rest}
      question={question}
      values={values}
      hidden={hidden}
      // 강의실 화면의 척도는 늘 막대이므로 여기서도 막대로 둔다.
      view={question.type === 'choice' ? room.settings.chart : 'bar'}
      problem={failed || hiddenFailed ? t('결과를 불러오지 못했습니다. 화면을 새로고침해 주세요.') : null}
    />
  );
}
