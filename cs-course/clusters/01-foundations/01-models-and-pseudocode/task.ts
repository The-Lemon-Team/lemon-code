export interface PastureSolution {
  width: number;
  length: number;
  maxArea: number;
}

/**
 * Задача 1: Переведите блок-схему/псевдокод maximum(A, B, C) в TypeScript
 * без использования Math.max — через явные сравнения.
 */
export function maxOfThree(a: number, b: number, c: number): number {
  throw new Error('TODO: implement maxOfThree');
}

/**
 * Задача 2: «Загон для скота».
 * Имеется проволока длиной `wireLength` (> 0). Нужно построить прямоугольный загон
 * с шириной `width` (2 отрезка) и длиной `length` (3 отрезка, включая перегородку):
 *   2 * width + 3 * length = wireLength
 * Верните оптимальные width, length и maxArea.
 * Если wireLength <= 0, выбросьте Error.
 */
export function optimalPastureDimensions(wireLength: number): PastureSolution {
  throw new Error('TODO: implement optimalPastureDimensions');
}
