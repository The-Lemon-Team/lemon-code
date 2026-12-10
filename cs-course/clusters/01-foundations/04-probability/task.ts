/**
 * Вероятность одновременного отказа всех `replicas` независимых дисков,
 * если вероятность отказа одного диска равна `singleFailProb` (0..1).
 */
export function allFailProbability(singleFailProb: number, replicas: number): number {
  throw new Error('TODO: implement allFailProbability');
}

/**
 * «Защита башни»: дан массив вероятностей попадания каждой башни (от 0 до 1).
 * Верните вероятность того, что ХОТЯ БЫ ОДНА башня попадёт в цель.
 * Для пустого массива верните 0.
 */
export function atLeastOneHitProbability(towerHitProbs: number[]): number {
  throw new Error('TODO: implement atLeastOneHitProbability');
}

/**
 * Биномиальное распределение: вероятность получить ровно `k` успехов
 * в `n` независимых испытаниях с вероятностью успеха `p`.
 * P(X = k) = C(n, k) * p^k * (1 - p)^(n - k)
 */
export function binomialProbability(n: number, k: number, p: number): number {
  throw new Error('TODO: implement binomialProbability');
}

/**
 * Вероятность получить НЕ БОЛЕЕ `maxK` успехов в `n` испытаниях (X <= maxK).
 */
export function binomialAtMost(n: number, maxK: number, p: number): number {
  throw new Error('TODO: implement binomialAtMost');
}
