import {
  allFailProbability,
  atLeastOneHitProbability,
  binomialAtMost,
  binomialProbability,
} from './task';

describe('Модуль 1.4: Вероятность и надёжность систем', () => {
  test('allFailProbability рассчитывает отказ реплик', () => {
    expect(allFailProbability(1 / 2000, 3)).toBeCloseTo(1 / 8_000_000_000, 14);
    expect(allFailProbability(0.01, 2)).toBeCloseTo(0.0001, 8);
  });

  test('atLeastOneHitProbability решает задачу «Защита башни»', () => {
    expect(atLeastOneHitProbability([0.2, 0.2, 0.2, 0.2, 0.2])).toBeCloseTo(1 - Math.pow(0.8, 5), 6);
    expect(atLeastOneHitProbability([0.5, 0.5, 0.5])).toBeCloseTo(0.875, 6);
    expect(atLeastOneHitProbability([])).toBe(0);
  });

  test('binomialProbability и binomialAtMost для «Формирования команды»', () => {
    expect(binomialProbability(23, 0, 0.5)).toBeCloseTo(1 / 8_388_608, 12);
    expect(binomialProbability(4, 2, 0.5)).toBeCloseTo(0.375, 6);
    expect(binomialAtMost(23, 7, 0.5)).toBeCloseTo(0.04657, 4);
  });
});
