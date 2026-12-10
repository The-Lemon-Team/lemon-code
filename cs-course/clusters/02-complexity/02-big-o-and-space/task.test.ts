import {
  estimateOps,
  hasDuplicatesFast,
  hasDuplicatesInPlaceSpaceO1,
  isEvenO1,
} from './task';

describe('Модуль 2.2: Нотация Big-O и пространственная сложность', () => {
  test('isEvenO1 работает за константное время для любых целых чисел', () => {
    expect(isEvenO1(0)).toBe(true);
    expect(isEvenO1(42)).toBe(true);
    expect(isEvenO1(-7)).toBe(false);
    expect(isEvenO1(1_000_000_001)).toBe(false);
  });

  test('hasDuplicatesFast и hasDuplicatesInPlaceSpaceO1 находят дубликаты', () => {
    expect(hasDuplicatesFast([1, 2, 3, 4, 2])).toBe(true);
    expect(hasDuplicatesFast([10, 20, 30])).toBe(false);
    expect(hasDuplicatesFast([])).toBe(false);

    const arr = [7, 3, 9, 3, 1];
    expect(hasDuplicatesInPlaceSpaceO1(arr)).toBe(true);
    expect(arr).toEqual([7, 3, 9, 3, 1]);
    expect(hasDuplicatesInPlaceSpaceO1([1, 2, 3])).toBe(false);
  });

  test('estimateOps оценивает порядок роста для разных классов Big-O', () => {
    expect(estimateOps('O(1)', 1_000_000)).toBe(1);
    expect(estimateOps('O(log n)', 1024)).toBeCloseTo(10, 5);
    expect(estimateOps('O(n)', 500)).toBe(500);
    expect(estimateOps('O(n log n)', 1024)).toBeCloseTo(10240, 5);
    expect(estimateOps('O(n^2)', 100)).toBe(10_000);
    expect(estimateOps('O(2^n)', 10)).toBe(1024);
  });
});
