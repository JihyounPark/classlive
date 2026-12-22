export type AnswerValue = string | number;

export interface Question {
  id: string;
  type: 'choice';
  text: string;
  options: string[];
}

/** 지금 진행 중인 문제. 학생은 이것만 볼 수 있다. */
export interface LiveQuestion {
  questionId: string;
  type: Question['type'];
  text: string;
  options: string[];
  open: boolean;
  showResult: boolean;
}

export interface Room {
  code: string;
  title: string;
  live: LiveQuestion | null;
}

export type RoomState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'ready'; room: Room };

export type Unsubscribe = () => void;

export class AnswerClosedError extends Error {
  constructor() {
    super('answer closed');
    this.name = 'AnswerClosedError';
  }
}

/** 화면 코드가 데이터를 읽고 쓰는 유일한 통로. 2단계에서 Firebase 구현으로 바꾼다. */
export interface QuizBackend {
  watchRoom(code: string, onChange: (state: RoomState) => void): Unsubscribe;

  // 학생
  watchMyAnswer(
    code: string,
    questionId: string,
    onChange: (value: AnswerValue | null) => void,
  ): Unsubscribe;
  /** 저장이 확인된 뒤에 끝난다. 마감됐으면 AnswerClosedError를 던진다. */
  submitAnswer(code: string, questionId: string, value: AnswerValue): Promise<void>;

  // 교사
  listQuestions(code: string): Promise<Question[]>;
  watchAnswers(
    code: string,
    questionId: string,
    onChange: (values: AnswerValue[]) => void,
  ): Unsubscribe;
  startQuestion(code: string, question: Question): Promise<void>;
  updateLive(
    code: string,
    change: Partial<Pick<LiveQuestion, 'open' | 'showResult'>>,
  ): Promise<void>;
  /** 진행 중인 문제를 내리고 지금까지 받은 답을 지운다. */
  resetRoom(code: string): Promise<void>;
}
