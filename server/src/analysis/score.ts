import { Requirement } from './analysis.schema';

export const MUST_WEIGHT = 3;
export const NICE_WEIGHT = 1;
function weightOf(r: Pick<Requirement, 'importance'>): number {
  return r.importance === 'must' ? MUST_WEIGHT : NICE_WEIGHT;
}

export function computeScore(
  requirements: Pick<Requirement, 'importance' | 'status'>[],
): number {

    const totalWeight = requirements.reduce((sum, r) => {
        return sum + weightOf(r);
    }, 0);

    const presentWeight = requirements.reduce((sum, r) => {
        return sum + (r.status === 'present' ? weightOf(r) : 0);
    }, 0);
    const score = totalWeight === 0 ? 0 : Math.round((presentWeight / totalWeight) * 100);
    return score;
}