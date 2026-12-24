/** 방 번호의 모양. 6자리로 늘리기 전에 만든 4자리 방도 계속 연다. */
export const isRoomCode = (code: string) => /^(\d{4}|\d{6})$/.test(code);

export type AnswerValue = string | number;

/** 학생에게 보이는 문제 */
export interface QuestionBody {
  type: 'choice' | 'scale' | 'short';
  text: string;
  /** choice는 보기, scale은 [1점의 뜻, 5점의 뜻], short는 빈 목록 */
  options: string[];
}

/** 원문 한 토막과 그 영어 */
export interface EnglishText {
  from: string;
  to: string;
  /** 선생님이 고친 영어. 자동 번역이 덮어쓰지 않는다. */
  edited: boolean;
}

/** 영어 화면에서 text와 options는 영어이고, original에 선생님이 쓴 원문이 있다. */
interface Translated {
  english?: EnglishText[];
  original?: Pick<QuestionBody, 'text' | 'options'>;
}

/** 선생님이 새로 쓴 문제 */
export interface QuestionDraft extends QuestionBody, Translated {
  /** 객관식의 정답 보기 번호(0부터). 정답이 없는 문제는 null */
  answer: number | null;
  /** 주관식 연습에서 가상 학생이 쓸 예상 답 */
  samples: string[];
  /** 풀이 시간(초). null이면 제한이 없다. */
  seconds: number | null;
}

/** 미리 써 둔 문제. 교사만 읽는다. */
export interface SavedQuestion extends QuestionDraft {
  id: string;
  order: number;
  /** 답을 받은 적이 있다. 답을 지우면 다시 false가 된다. */
  asked: boolean;
  /** 토론한 뒤 다시 투표한 적이 있다. 처음 답과 다시 낸 답이 따로 남아 있다. */
  revoted: boolean;
}

/** 처음 투표와 다시 투표 */
export type Round = 1 | 2;

/** 한 문제의 답이 모이는 자리. 다시 투표는 다른 자리에 모아 처음 답을 남긴다. */
export const answersId = (questionId: string, round: Round) =>
  round === 2 ? `${questionId}-r2` : questionId;

/** 방마다 정하는 진행 방식 */
export interface RoomSettings {
  /** 한 번만 낼 수 있다. 아니면 마감 전까지 바꿀 수 있다. */
  once: boolean;
  /** 마감하고 잠깐 뒤 다음 문제로 저절로 넘어간다. */
  auto: boolean;
  /** 마감하면 강의실 화면을 결과로 바꾼다. 아니면 문제만 보인 채로 둔다. */
  reveal: boolean;
  /** 답을 받는 동안에도 강의실 화면에 결과를 보이며 시작한다. */
  stats: boolean;
  /** 강의실 화면의 객관식 차트 모양 */
  chart: ChoiceView;
}

export type ChoiceView = 'bar' | 'pie';

/** 먼저 낸 답에 끌리지 않게 투표 중에는 결과를 숨기고, 마감하면 보인다. */
export const DEFAULT_SETTINGS: RoomSettings = {
  once: false,
  auto: false,
  reveal: true,
  stats: false,
  chart: 'bar',
};

/**
 * open: 누구나 들어온다. locked: 먼저 들어온 휴대폰만 계속 쓴다.
 * left: 선생님이 나간 방. 먼저 들어온 휴대폰은 기다리고, 이어서 다시 열 수 있다.
 * ended: 끝난 방. 아무도 들어올 수 없고 결과만 남는다. 다시 열 수 없다.
 */
export type Entry = 'open' | 'locked' | 'left' | 'ended';

/** 남은 시간. 답을 받는 동안에는 풀이 시간이고, 마감한 뒤에는 다음 문제로 넘어가기까지의 시간이다. */
export interface Timer {
  /** 처음 주어진 시간(밀리초) */
  total: number;
  /** 끝나는 때. 이 기기의 시계에 맞춘 값이다. 멈춰 두었으면 null */
  endsAt: number | null;
  /** 멈춰 둔 동안 남은 시간(밀리초) */
  left: number;
}

/** 다시 투표한 문제에서 강의실 화면에 보일 결과 */
export type Shown = 'first' | 'second' | 'both';

/** 방과 상관없이 만들어 둔 문제. 방에는 복사해 넣으므로 고치거나 지워도 이미 만든 방은 그대로다. */
export interface LibraryQuestion extends QuestionDraft {
  id: string;
}

/** 함께 낼 문제 묶음 */
export interface QuestionGroup {
  id: string;
  title: string;
  /** 내는 순서. 지운 문제는 들어 있지 않다. */
  questionIds: string[];
}

/**
 * 방 목록의 한 줄. 화면에서는 같은 문제로 연 방들의 묶음을 "기본틀", 연 것 하나하나를 "방"이라고 부른다.
 * 방마다 번호와 결과가 따로 있다.
 */
export interface RoomEntry {
  /** 학생이 입장할 때 쓰는 번호 */
  code: string;
  title: string;
  /** 같은 문제로 연 방끼리 같은 값. 처음 만든 방의 번호다. */
  setId: string;
  /** 분반 이름. 비어 있으면 연 날짜와 시각으로 부른다. */
  name: string;
  openedAt: number;
  state: 'open' | 'left' | 'ended';
  /** 문제 수. null이면 이 기능이 생기기 전에 만든 방이라 아직 세지 않았다. */
  size: number | null;
  /** 나가거나 끝낼 때 센 참여 인원. 아직 세지 않았으면 null */
  joined: number | null;
  /**
   * 이어서 열지 않는 나간 방. 끝내지 않고 나가기가 생기기 전에 모든 문제를 마치고 나간 옛 방만 true이다.
   * null이면 아직 확인하지 않은 옛 방이다.
   */
  finished: boolean | null;
}

/** 선생님이 만들어 둔 문제와 문제 그룹, 연 방. 모두 최근 것부터 */
export interface Library {
  questions: LibraryQuestion[];
  groups: QuestionGroup[];
  rooms: RoomEntry[];
}

/** 지금 진행 중인 문제. 학생은 이것만 볼 수 있다. */
export interface LiveQuestion extends QuestionBody, Translated {
  /** 영어로 보는 학생에게 보일 문제. 아직 번역하지 않았으면 없다. */
  en?: Pick<QuestionBody, 'text' | 'options'> | null;
  /** 답이 모이는 자리. 다시 투표 중이면 문제의 id와 다르다. */
  questionId: string;
  /** 문제 목록에서의 id */
  baseId: string;
  round: Round;
  /** 다시 투표했을 때만 쓴다. */
  shown: Shown;
  /** 한 번 낸 답은 바꿀 수 없다. */
  once: boolean;
  timer: Timer | null;
  /** 늦게 온 학생을 위해 강의실 화면에 문제 대신 QR을 띄운다. */
  qr: boolean;
  open: boolean;
  /** 강의실 화면에도 통계를 보인다. 교수 화면에는 늘 보인다. */
  showResult: boolean;
  /** 끝낸 문제의 결과를 다시 보여 주는 중이다. 답은 받지 않는다. */
  review: boolean;
  /** 선생님이 정답을 공개한 뒤에만 들어 있다. 그 전에는 null이라 학생이 알 수 없다. */
  answer: number | null;
}

export interface Room {
  code: string;
  title: string;
  settings: RoomSettings;
  entry: Entry;
  /** 답을 모두 지운 때. 바뀌면 들어와 있던 학생이 입장 표시를 다시 남긴다. */
  clearedAt: number;
  /** 입장한 학생 수를 세고 있다. 문제를 진행하는 동안에는 세지 않는다. */
  lobby: boolean;
  live: LiveQuestion | null;
}

/** 진행 중인 문제에서 교수가 바꿀 수 있는 것 */
export type LiveChange = Partial<
  Pick<LiveQuestion, 'open' | 'showResult' | 'answer' | 'timer' | 'shown' | 'qr' | 'en'>
>;

export interface StartOptions {
  /** 강의실 화면에도 통계를 보일지 */
  showResult: boolean;
  once: boolean;
  /** 2이면 처음 답을 남겨 둔 채 다시 투표한다. */
  round?: Round;
  /** 두 번째 투표에서 이미 받은 답을 지우고 새로 받는다. */
  fresh?: boolean;
}

/** 방을 열지 않고 읽은 한 문제의 결과. 다시 투표했으면 마지막 투표의 답이다. */
export interface QuestionResult {
  question: SavedQuestion;
  /** 방의 문제 목록에서 몇 번째인지(0부터) */
  position: number;
  values: AnswerValue[];
  present: number;
  /** 화면에서 숨긴 답 */
  hidden: string[];
}

/** 한 문제에 모인 답 */
export interface AnswerState {
  values: AnswerValue[];
  /** 이 문제를 휴대폰에 띄운 학생 수. 답한 학생도 센다. */
  present: number;
}

export type RoomState =
  | { status: 'loading' }
  /** 인터넷이 끊겨 아직 읽지 못함. 연결되면 저절로 이어진다. */
  | { status: 'offline' }
  /** 저절로 풀리지 않는 문제. 새로고침해야 한다. */
  | { status: 'error' }
  | { status: 'missing' }
  /** stale이면 연결이 끊겨 마지막으로 받은 내용이다. */
  | { status: 'ready'; room: Room; stale?: boolean };

/** loading은 로그인 여부를 확인하는 중 */
export type TeacherState = { status: 'loading' | 'signedOut' | 'signedIn' };

export type Unsubscribe = () => void;

export class AnswerClosedError extends Error {
  constructor() {
    super('answer closed');
    this.name = 'AnswerClosedError';
  }
}

/** 같은 이름의 기본틀이 이미 있다. */
export class SameTitleError extends Error {
  constructor() {
    super('title already used');
    this.name = 'SameTitleError';
  }
}

export class SignInError extends Error {
  constructor(readonly reason: 'cancelled' | 'popupBlocked' | 'network' | 'unknown') {
    super(`sign-in failed: ${reason}`);
    this.name = 'SignInError';
  }
}

/** 화면 코드가 데이터를 읽고 쓰는 유일한 통로 */
export interface QuizBackend {
  // 학생
  watchRoom(code: string, onChange: (state: RoomState) => void): Unsubscribe;
  watchMyAnswer(
    code: string,
    questionId: string,
    onChange: (value: AnswerValue | null) => void,
  ): Unsubscribe;
  /** 방에 들어왔다고 알린다. 선생님이 입장한 학생 수를 볼 수 있다. */
  markJoined(code: string): Promise<void>;
  /** 이 문제를 보고 있다고 알린다. 이미 답했으면 아무것도 바꾸지 않는다. */
  markPresent(code: string, questionId: string): Promise<void>;
  /** 저장이 확인된 뒤에 끝난다. 마감됐으면 AnswerClosedError를 던진다. */
  submitAnswer(code: string, questionId: string, value: AnswerValue): Promise<void>;

  // 교사
  watchTeacher(onChange: (state: TeacherState) => void): Unsubscribe;
  /** 실패하면 SignInError를 던진다. */
  signInTeacher(): Promise<void>;
  signOutTeacher(): Promise<void>;
  watchLibrary(onChange: (library: Library) => void, onError: () => void): Unsubscribe;
  /** id가 없으면 새로 만든다. */
  saveLibraryQuestion(draft: QuestionDraft, id?: string): Promise<void>;
  /**
   * 자동 번역을 문제와 함께 저장한다. 선생님이 고친 영어는 덮어쓰지 않는다.
   * code가 null이면 만들어 둔 문제, 아니면 그 방의 문제다.
   */
  saveEnglish(code: string | null, questionId: string, english: EnglishText[]): Promise<void>;
  /** 문제를 지우고, 들어 있던 그룹에서도 뺀다. */
  deleteLibraryQuestion(id: string): Promise<void>;
  /** 이미 똑같은 문제가 있으면 건너뛰고, 새로 넣은 수를 돌려준다. */
  copyToLibrary(drafts: QuestionDraft[]): Promise<number>;
  /** id가 없으면 새로 만든다. */
  saveGroup(group: Omit<QuestionGroup, 'id'>, id?: string): Promise<void>;
  /** 그룹만 지운다. 문제는 남는다. */
  deleteGroup(id: string): Promise<void>;
  /**
   * 새 기본틀을 만들고 첫 방을 연다. name은 첫 방의 분반 이름이다. 쓰이지 않는 번호를 골라 돌려준다.
   * 같은 이름의 기본틀이 있으면 SameTitleError를 던진다.
   */
  createRoom(title: string, name: string, questions: QuestionDraft[], settings: RoomSettings): Promise<string>;
  saveSettings(code: string, settings: RoomSettings): Promise<void>;
  /** 입장을 마감하거나 다시 허용한다. */
  setEntry(code: string, entry: 'open' | 'locked'): Promise<void>;
  /** 진행 중이던 문제를 내리고 새 학생을 막는다. 들어온 학생의 기록은 그대로 둔다. */
  leaveRoom(code: string): Promise<void>;
  /** 나간 방을 나가기 전의 입장 상태로 다시 연다. */
  resumeRoom(code: string): Promise<void>;
  /** 방을 끝내고 들어온 학생의 기록을 지운다. 결과는 남는다. 다시 열 수 없다. */
  endRoom(code: string): Promise<void>;
  /** 같은 문제로 방을 하나 더 열고 새 번호를 돌려준다. 이미 연 방들은 그대로다. */
  openCopy(setId: string, name: string): Promise<string>;
  /** 분반 이름을 바꾼다. */
  renameCopy(code: string, name: string): Promise<void>;
  /** 기본틀의 이름, 곧 같은 문제로 연 모든 방의 제목을 바꾼다. 다른 기본틀과 같으면 SameTitleError를 던진다. */
  renameSet(setId: string, title: string): Promise<void>;
  /** 방을 열지 않고 낸 문제의 결과를 읽는다. */
  readResults(code: string): Promise<QuestionResult[]>;
  /** 진행 중인 문제가 없고 열려 있는 방이면 입장한 학생을 세기 시작한다. */
  openLobby(code: string): Promise<void>;
  /** 내가 만든 방이면 방 목록에 올린다. 이미 있으면 빠진 정보만 채운다. */
  rememberRoom(code: string): Promise<void>;
  /** 내가 만든 방이 아니면 missing으로 알린다. */
  watchOwnRoom(code: string, onChange: (state: RoomState) => void): Unsubscribe;
  /** 입장한 학생 수 */
  watchJoined(code: string, onChange: (count: number) => void, onError: () => void): Unsubscribe;
  watchAnswers(
    code: string,
    questionId: string,
    onChange: (state: AnswerState) => void,
    onError: () => void,
  ): Unsubscribe;
  /** 화면에서 숨긴 답. 새로고침해도 남는다. */
  watchHiddenWords(
    code: string,
    questionId: string,
    onChange: (words: string[]) => void,
    onError: () => void,
  ): Unsubscribe;
  hideWord(code: string, questionId: string, word: string): Promise<void>;
  showAllWords(code: string, questionId: string): Promise<void>;
  /** 문제 목록. 순서대로 알려 준다. */
  watchQuestions(
    code: string,
    onChange: (questions: SavedQuestion[]) => void,
    onError: () => void,
  ): Unsubscribe;
  /** 새 문제를 목록 끝에 더하고 돌려준다. */
  addQuestion(code: string, draft: QuestionDraft): Promise<SavedQuestion>;
  /** 여러 문제를 순서대로 목록 끝에 더한다. */
  addQuestions(code: string, drafts: QuestionDraft[]): Promise<void>;
  /** 문제를 고친다. 유형이나 보기가 바뀌면 받은 답이 맞지 않으므로 함께 지운다. */
  updateQuestion(code: string, question: SavedQuestion, draft: QuestionDraft): Promise<void>;
  /** 여러 문제의 풀이 시간을 바꾼다. */
  setSeconds(code: string, questionIds: string[], seconds: number | null): Promise<void>;
  /** 문제와 받은 답을 지운다. */
  deleteQuestion(code: string, questionId: string): Promise<void>;
  /** 두 문제의 순서를 맞바꾼다. */
  swapQuestions(code: string, a: SavedQuestion, b: SavedQuestion): Promise<void>;
  /** 이 문제의 답을 받기 시작한다. 풀이 시간이 있으면 시간도 흐르기 시작한다. */
  startQuestion(code: string, question: SavedQuestion, options: StartOptions): Promise<void>;
  /** 끝낸 문제의 결과를 강의실 화면에 띄운다. 답은 받지 않는다. */
  reviewQuestion(code: string, question: SavedQuestion): Promise<void>;
  /** 서버에 있는 답의 수. questionId가 없으면 방 전체를 센다. */
  countAnswers(code: string, questionId?: string): Promise<number>;
  /** 방의 답과 숨긴 단어를 모두 지운다. 문제는 남는다. */
  clearAnswers(code: string): Promise<void>;
  /** 답, 문제, 방 순서로 지운다. 되돌릴 수 없다. */
  deleteRoom(code: string): Promise<void>;
  updateLive(code: string, change: LiveChange): Promise<void>;
  /** 진행 중인 문제를 내린다. 받은 답은 남는다. */
  endQuestion(code: string): Promise<void>;
}

/** 방 하나를 진행하는 데 필요한 부분. 연습 화면은 이것만 가상으로 바꿔 끼운다. */
export type RoomBackend = Pick<
  QuizBackend,
  | 'watchOwnRoom'
  | 'watchJoined'
  | 'watchAnswers'
  | 'watchHiddenWords'
  | 'hideWord'
  | 'showAllWords'
  | 'watchQuestions'
  | 'saveSettings'
  | 'setSeconds'
  | 'startQuestion'
  | 'reviewQuestion'
  | 'updateLive'
  | 'endQuestion'
>;
