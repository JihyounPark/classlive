import type { Question } from '../types';

export const DEMO_CODE = '1234';
export const DEMO_TITLE = '연습 수업';

export const DEMO_QUESTIONS: Question[] = [
  {
    id: 'q1',
    type: 'choice',
    text: '오늘 수업, 지금까지 얼마나 이해했나요?',
    options: ['완전히 이해했어요', '대체로 이해했어요', '조금 헷갈려요', '거의 모르겠어요'],
  },
  {
    id: 'q2',
    type: 'choice',
    text: '웹페이지의 글자 색을 바꿀 때 쓰는 것은 무엇일까요?',
    options: ['HTML', 'CSS', 'JavaScript', 'GitHub'],
  },
  {
    id: 'q3',
    type: 'choice',
    text: 'AI가 만든 코드는 확인하지 않고 바로 써도 된다.',
    options: ['O', 'X'],
  },
];

/** 가상 학생이 각 보기를 고를 비율 */
export const DEMO_WEIGHTS: Record<string, number[]> = {
  q1: [5, 12, 8, 3],
  q2: [4, 17, 5, 2],
  q3: [6, 22],
};

export const VIRTUAL_STUDENT_COUNT = 28;
