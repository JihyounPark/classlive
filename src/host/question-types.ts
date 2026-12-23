import type { QuestionDraft } from '../data';

export const TYPE_NAMES = { choice: '객관식', scale: '척도', short: '주관식' };

/** 선생님 목록에 보일 보기. 정답이 있으면 함께 적는다. */
export const optionSummary = ({ options, answer }: QuestionDraft) =>
  options.join(' / ') + (answer === null ? '' : ` · 정답: ${options[answer]}`);
