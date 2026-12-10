import { predictPolynomialScaling, selectionSortWithMetrics } from './task';

describe('Модуль 2.1: Оценка затрат времени T(n)', () => {
  test('selectionSortWithMetrics сортирует копию и считает n*(n-1)/2 сравнений', () => {
    const source = [5, 2, 4, 1, 3];
    const report = selectionSortWithMetrics(source);

    expect(source).toEqual([5, 2, 4, 1, 3]); // исходный массив не мутирован
    expect(report.sorted).toEqual([1, 2, 3, 4, 5]);
    expect(report.comparisons).toBe((5 * 4) / 2); // 10
    expect(report.swaps).toBeGreaterThan(0);
  });

  test('на уже отсортированном массиве swaps === 0, но comparisons всё равно n*(n-1)/2', () => {
    const report = selectionSortWithMetrics([1, 2, 3, 4, 5, 6]);
    expect(report.sorted).toEqual([1, 2, 3, 4, 5, 6]);
    expect(report.comparisons).toBe(15);
    expect(report.swaps).toBe(0);
  });

  test('predictPolynomialScaling оценивает рост затрат при увеличении входа', () => {
    expect(predictPolynomialScaling(2, 2)).toBe(4);
    expect(predictPolynomialScaling(2, 10)).toBe(100);
    expect(predictPolynomialScaling(3, 10)).toBe(1000);
  });
});
