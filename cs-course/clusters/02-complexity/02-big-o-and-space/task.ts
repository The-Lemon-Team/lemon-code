export type BigOClass = 'O(1)' | 'O(log n)' | 'O(n)' | 'O(n log n)' | 'O(n^2)' | 'O(2^n)';

/**
 * Проверка чётности целого числа за O(1) времени (через побитовое И или остаток).
 */
export function isEvenO1(n: number): boolean {
  throw new Error('TODO: implement isEvenO1');
}

/**
 * Поиск дубликатов за O(n) времени с использованием O(n) дополнительной памяти (Set).
 */
export function hasDuplicatesFast(nums: readonly number[]): boolean {
  throw new Error('TODO: implement hasDuplicatesFast');
}

/**
 * Поиск дубликатов с O(1) дополнительной памяти (без создания Set/Map/копии массива).
 * Примечание: не мутируйте входной массив, используйте вложенный проход O(n^2).
 */
export function hasDuplicatesInPlaceSpaceO1(nums: readonly number[]): boolean {
  throw new Error('TODO: implement hasDuplicatesInPlaceSpaceO1');
}

/**
 * Теоретическая оценка количества операций для заданного класса Big-O и размера входа n (>= 1):
 * - 'O(1)' => 1
 * - 'O(log n)' => Math.log2(n)
 * - 'O(n)' => n
 * - 'O(n log n)' => n * Math.log2(n)
 * - 'O(n^2)' => n * n
 * - 'O(2^n)' => Math.pow(2, n)
 */
export function estimateOps(complexity: BigOClass, n: number): number {
  throw new Error('TODO: implement estimateOps');
}
