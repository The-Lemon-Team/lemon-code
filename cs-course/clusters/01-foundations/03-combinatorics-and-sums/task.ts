/**
 * Факториал неотрицательного целого числа n (0! = 1).
 * При n < 0 или нецелом n выбрасывает Error.
 */
export function factorial(n: number): number {
  throw new Error('TODO: implement factorial');
}

/**
 * Число размещений без повторений: P(n, m) = n! / (n - m)!
 * (0 <= m <= n).
 */
export function permutationsCount(n: number, m: number): number {
  throw new Error('TODO: implement permutationsCount');
}

/**
 * Число сочетаний (бином): C(n, m) = n! / (m! * (n - m)!)
 * (0 <= m <= n). Старайтесь избегать лишнего переполнения при делении.
 */
export function combinationsCount(n: number, m: number): number {
  throw new Error('TODO: implement combinationsCount');
}

/**
 * Количество уникальных перестановок символов строки (учитывая повторяющиеся символы).
 * Например, 'BOOK' -> 12, 'AAA' -> 1.
 */
export function uniqueStringPermutationsCount(text: string): number {
  throw new Error('TODO: implement uniqueStringPermutationsCount');
}

/**
 * Сумма натуральных чисел от 1 до n по формуле Гаусса за O(1).
 * Для n <= 0 возвращает 0.
 */
export function gaussSum(n: number): number {
  throw new Error('TODO: implement gaussSum');
}

/**
 * Задача «Недорогой перелёт»: количество пар (день_отъезда, день_возврата)
 * в интервале из `days` дней при условии возврат >= отъезд.
 */
export function flightDayPairs(days: number): number {
  throw new Error('TODO: implement flightDayPairs');
}

/**
 * Генерирует все сочетания размера k из массива items (порядок внутри сочетания как в items).
 */
export function generateCombinations<T>(items: T[], k: number): T[][] {
  throw new Error('TODO: implement generateCombinations');
}
