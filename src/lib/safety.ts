/**
 * 앵무새가 무조건 따라 하지 않도록 재생 전에 확인하는 간단한 문장 점검.
 * 완벽한 판별기가 아니며, 확인 단계를 한 번 더 보여주기 위한 장치입니다.
 */
const CRISIS = [
  '죽고 싶', '죽고싶', '죽을래', '죽어버리', '자살', '자해', '사라지고 싶', '사라지고싶',
  '없어지고 싶', '없어지고싶', '살기 싫', '살기싫', '끝내고 싶', '끝내고싶', '태어나지 말',
];
const HARSH = [
  '쓸모없', '쓸모 없', '한심', '멍청', '바보', '병신', '등신', '못난', '구제불능', '최악이야',
  '실패작', '싫어 나', '내가 싫', '나 따위', '나같은', '나 같은 게', '꺼져', '역겨', '찐따', '루저',
];

export type SafetyLevel = 'ok' | 'harsh' | 'crisis';

export function checkText(text: string | null | undefined): SafetyLevel {
  if (!text) return 'ok';
  const t = text.replace(/\s+/g, ' ');
  if (CRISIS.some((w) => t.includes(w))) return 'crisis';
  if (HARSH.some((w) => t.includes(w))) return 'harsh';
  return 'ok';
}

export const HELP_LINES = [
  { name: '자살예방상담전화', number: '109' },
  { name: '정신건강위기상담전화', number: '1577-0199' },
];
