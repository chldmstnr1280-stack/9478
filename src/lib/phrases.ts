export type Category = 'self_kindness' | 'common_humanity' | 'mindfulness' | 'free';

export interface Phrase {
  text: string;
  category: Exclude<Category, 'free'>;
}

export const PHRASES: Phrase[] = [
  { text: '오늘도 살아내느라 애썼어.', category: 'self_kindness' },
  { text: '완벽하지 않아도 괜찮아.', category: 'self_kindness' },
  { text: '힘들면 쉬어도 돼.', category: 'self_kindness' },
  { text: '모든 것을 잘해야 하는 건 아니야.', category: 'self_kindness' },
  { text: '실수해도 너의 가치는 변하지 않아.', category: 'self_kindness' },
  { text: '다른 사람에게 주었던 다정함을 너에게도 주고 싶어.', category: 'self_kindness' },
  { text: '나는 실수할 수도 있어.', category: 'self_kindness' },
  { text: '오늘의 나도 충분히 소중해.', category: 'self_kindness' },
  { text: '누구에게나 힘든 날이 있어.', category: 'common_humanity' },
  { text: '이런 마음을 느끼는 사람이 나 혼자만은 아니야.', category: 'common_humanity' },
  { text: '서툰 건 사람이라서 그래.', category: 'common_humanity' },
  { text: '모두가 조금씩 흔들리며 살아가.', category: 'common_humanity' },
  { text: '지금 당장 괜찮아지지 않아도 돼.', category: 'mindfulness' },
  { text: '지금 내가 힘들다는 것을 알아차렸어.', category: 'mindfulness' },
  { text: '이 마음도 천천히 지나갈 거야.', category: 'mindfulness' },
  { text: '숨 한 번 고르고, 지금 여기에 있어도 돼.', category: 'mindfulness' },
];

export const CATEGORY_LABEL: Record<Category, string> = {
  self_kindness: '나에게 친절하게',
  common_humanity: '누구에게나 있는 일',
  mindfulness: '있는 그대로 알아차리기',
  free: '나의 말',
};

/** 하루 단위로 바뀌는 추천 문장 세 개 (각 요소에서 하나씩) */
export function dailyPhrases(seed: number): Phrase[] {
  const cats: Phrase['category'][] = ['self_kindness', 'common_humanity', 'mindfulness'];
  return cats.map((c, i) => {
    const pool = PHRASES.filter((p) => p.category === c);
    return pool[(seed + i * 3) % pool.length];
  });
}

export const DEFAULT_COMFORT: string[] = [
  '오늘은 아무것도 하지 않아도 괜찮아.',
  '지금 당장 괜찮아지지 않아도 돼.',
  '누구에게나 힘든 날이 있어.',
  '여기까지 온 것만으로도 충분해.',
];
