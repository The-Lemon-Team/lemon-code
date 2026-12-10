import {
  convertBase,
  evaluateFragileDbRequirements,
  findValidDbStates,
  iff,
  implies,
  twoBitAdder,
} from './task';

describe('Модуль 1.2: Логика, таблицы истинности и системы счисления', () => {
  test('implies и iff соответствуют таблице 1.1', () => {
    expect(implies(true, true)).toBe(true);
    expect(implies(true, false)).toBe(false);
    expect(implies(false, true)).toBe(true);
    expect(implies(false, false)).toBe(true);

    expect(iff(true, true)).toBe(true);
    expect(iff(false, false)).toBe(true);
    expect(iff(true, false)).toBe(false);
    expect(iff(false, true)).toBe(false);
  });

  test('evaluateFragileDbRequirements и findValidDbStates находят ровно 6 валидных состояний из 16', () => {
    const invalid = evaluateFragileDbRequirements({
      aLocked: true,
      bCanSave: true,
      cWriteQueueFull: false,
      dCacheFull: true,
    });
    expect(invalid.rule4).toBe(false);
    expect(invalid.allValid).toBe(false);

    const validStates = findValidDbStates();
    expect(validStates).toHaveLength(6);
    expect(validStates.every((s) => s.aLocked === false)).toBe(true);
  });

  test('twoBitAdder складывает двухразрядные двоичные числа', () => {
    expect(twoBitAdder(1, 0, 1, 1)).toEqual([1, 0, 1]); // 2 + 3 = 5
    expect(twoBitAdder(0, 0, 0, 0)).toEqual([0, 0, 0]); // 0 + 0 = 0
    expect(twoBitAdder(1, 1, 1, 1)).toEqual([1, 1, 0]); // 3 + 3 = 6
    expect(twoBitAdder(0, 1, 0, 1)).toEqual([0, 1, 0]); // 1 + 1 = 2
  });

  test('convertBase переводит число 4321 между системами счисления (рис. I.1)', () => {
    expect(convertBase('4321', 10, 2)).toBe('1000011100001');
    expect(convertBase('4321', 10, 8)).toBe('10341');
    expect(convertBase('4321', 10, 16)).toBe('10E1');
    expect(convertBase('10E1', 16, 10)).toBe('4321');
  });
});
