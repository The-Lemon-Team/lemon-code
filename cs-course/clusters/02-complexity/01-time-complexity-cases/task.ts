export interface SelectionSortReport {
  sorted: number[];
  comparisons: number;
  swaps: number;
}

/**
 * Сортировка выбором без мутации исходного массива.
 * Возвращает отсортированную копию и точное количество:
 * - `comparisons`: сравнений элементов `arr[i] < arr[smallest]`
 * - `swaps`: обменов элементов (выполняйте swap только если `smallest !== current`
 *   или всегда 1 раз на итерацию — внимание на тест!).
 *
 * Уточнение контракта: выполняйте swap на каждой итерации внешнего цикла
 * только если `smallest !== current` (чтобы в лучшем случае на отсортированном
 * массиве swaps === 0).
 */
export function selectionSortWithMetrics(input: readonly number[]): SelectionSortReport {
  throw new Error('TODO: implement selectionSortWithMetrics');
}

/**
 * Прогноз коэффициента роста числа операций T(k * n) / T(n)
 * для полиномиальной сложности с доминантной степенью `power` (например 1, 2, 3)
 * при увеличении объёма данных в `scaleFactor` раз.
 */
export function predictPolynomialScaling(power: number, scaleFactor: number): number {
  throw new Error('TODO: implement predictPolynomialScaling');
}
