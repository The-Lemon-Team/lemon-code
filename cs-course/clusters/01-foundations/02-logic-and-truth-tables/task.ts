export interface FragileDbState {
  aLocked: boolean;
  bCanSave: boolean;
  cWriteQueueFull: boolean;
  dCacheFull: boolean;
}

export interface FragileDbEvaluation {
  rule1: boolean; // A -> B
  rule2: boolean; // !(A AND C)
  rule3: boolean; // C OR D
  rule4: boolean; // D -> !A
  allValid: boolean;
}

export type Bit = 0 | 1;

/**
 * Логическая импликация A -> B (!A || B).
 */
export function implies(a: boolean, b: boolean): boolean {
  throw new Error('TODO: implement implies');
}

/**
 * Двусторонняя условная зависимость A <-> B.
 */
export function iff(a: boolean, b: boolean): boolean {
  throw new Error('TODO: implement iff');
}

/**
 * Проверка 4 требований к «Хрупкой системе» (с. 27–28):
 * 1) A -> B
 * 2) !(A && C)
 * 3) C || D
 * 4) D -> !A
 */
export function evaluateFragileDbRequirements(state: FragileDbState): FragileDbEvaluation {
  throw new Error('TODO: implement evaluateFragileDbRequirements');
}

/**
 * Перебирает все 16 комбинаций (A, B, C, D) и возвращает только те состояния,
 * в которых выполняются все 4 требования.
 */
export function findValidDbStates(): FragileDbState[] {
  throw new Error('TODO: implement findValidDbStates');
}

/**
 * Модель 2-разрядного двоичного сумматора на логических операциях (рис. 1.6).
 * Складывает два 2-битных числа (a1, a0) + (b1, b0) и возвращает 3 бита [s2, s1, s0].
 * Пример: 2 (1, 0) + 3 (1, 1) => 5 ([1, 0, 1]).
 */
export function twoBitAdder(a1: Bit, a0: Bit, b1: Bit, b0: Bit): [Bit, Bit, Bit] {
  throw new Error('TODO: implement twoBitAdder');
}

/**
 * Переводит неотрицательное целое число из системы с основанием fromBase (2, 8, 10, 16)
 * в систему с основанием toBase (2, 8, 10, 16). Буквы в 16-ричной — в верхнем регистре.
 */
export function convertBase(value: string, fromBase: 2 | 8 | 10 | 16, toBase: 2 | 8 | 10 | 16): string {
  throw new Error('TODO: implement convertBase');
}
