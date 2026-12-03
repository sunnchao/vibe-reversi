import { getLegalIndices, makeGame, playMove, SKILLS, type FriendGame, type SkillKey } from '../../src/friends/game';

export const SKILL_KEYS = Object.keys(SKILLS) as SkillKey[];
export const SKILL_PRACTICE_TEXT = {
  bomb: {
    next: '在 C4 落子，观察落点上方的白棋。',
    result: '这一手额外翻转了 C3 的白棋。',
  },
  insight: {
    next: '按方框标出的建议落点落子。',
    result: '你已按洞察给出的建议完成落子。',
  },
  charge: {
    next: '在任意光点处落子，观察能量变化。',
    result: '这一手获得 3 点能量，其中 2 点来自蓄势。',
  },
} satisfies Record<SkillKey, { next: string; result: string }>;

export interface SkillPractice {
  key: SkillKey;
  game: FriendGame;
  step: 'activate' | 'place' | 'complete';
}

export function createSkillPractice(key: SkillKey): SkillPractice {
  let game = makeGame('local', 'easy', 'skills');
  if (key === 'bomb') {
    for (const index of [19, 18]) game = playMove(game, index, game.turn).game;
  }
  return { key, game, step: 'activate' };
}

export function skillPracticeTargets(practice: SkillPractice): number[] {
  if (practice.step !== 'place') return [];
  if (practice.key === 'bomb') return [26];
  if (practice.key === 'insight') return practice.game.revealed ? [practice.game.revealed.i] : [];
  return getLegalIndices(practice.game);
}
