import {
  combinationsCount,
  factorial,
  flightDayPairs,
  gaussSum,
  generateCombinations,
  permutationsCount,
  uniqueStringPermutationsCount,
} from './task';

describe('Модуль 1.3: Комбинаторика и правило суммирования', () => {
  test('factorial и базовые размещения/сочетания', () => {
    expect(factorial(0)).toBe(1);
    expect(factorial(5)).toBe(120);
    let negErr: unknown = null;
    try {
      factorial(-1);
    } catch (err) {
      negErr = err;
    }
    expect(negErr).toBeInstanceOf(Error);
    expect((negErr as Error).message).not.toMatch(/TODO/);

    expect(permutationsCount(13, 6)).toBe(1_235_520);
    expect(combinationsCount(13, 6)).toBe(1716);
    expect(combinationsCount(30, 2)).toBe(435);
    expect(combinationsCount(64, 8)).toBe(4_426_165_368);
  });

  test('uniqueStringPermutationsCount учитывает дубликаты символов', () => {
    expect(uniqueStringPermutationsCount('BOOK')).toBe(12);
    expect(uniqueStringPermutationsCount('AAA')).toBe(1);
    expect(uniqueStringPermutationsCount('CODE')).toBe(24);
  });

  test('gaussSum и flightDayPairs совпадают с примерами из книги', () => {
    expect(gaussSum(100)).toBe(5050);
    expect(gaussSum(0)).toBe(0);
    expect(flightDayPairs(30)).toBe(465);
  });

  test('generateCombinations возвращает все C(n, k) комбинаций', () => {
    expect(generateCombinations(['A', 'B', 'C', 'D'], 2)).toEqual([
      ['A', 'B'],
      ['A', 'C'],
      ['A', 'D'],
      ['B', 'C'],
      ['B', 'D'],
      ['C', 'D'],
    ]);
    expect(generateCombinations([1, 2, 3], 0)).toEqual([[]]);
    expect(generateCombinations([1, 2], 5)).toEqual([]);
  });
});
