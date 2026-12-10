import { maxOfThree, optimalPastureDimensions } from './task';

describe('Модуль 1.1: Идеи, псевдокод и математические модели', () => {
  describe('maxOfThree', () => {
    it('возвращает максимум среди трёх различных чисел', () => {
      expect(maxOfThree(3, 9, 5)).toBe(9);
      expect(maxOfThree(12, 4, 7)).toBe(12);
      expect(maxOfThree(1, 2, 10)).toBe(10);
    });

    it('корректно работает с отрицательными и равными значениями', () => {
      expect(maxOfThree(-10, -3, -25)).toBe(-3);
      expect(maxOfThree(5, 5, 2)).toBe(5);
      expect(maxOfThree(4, 4, 4)).toBe(4);
    });
  });

  describe('optimalPastureDimensions', () => {
    it('находит оптимальные размеры для L = 100 как в примере из книги', () => {
      const res = optimalPastureDimensions(100);
      expect(res.width).toBeCloseTo(25, 5);
      expect(res.length).toBeCloseTo(100 / 6, 5);
      expect(res.maxArea).toBeCloseTo(10000 / 24, 5);
    });

    it('находит точные значения для L = 120', () => {
      const res = optimalPastureDimensions(120);
      expect(res.width).toBeCloseTo(30, 5);
      expect(res.length).toBeCloseTo(20, 5);
      expect(res.maxArea).toBeCloseTo(600, 5);
    });

    it('выбрасывает ошибку при неположительной длине проволоки', () => {
      for (const bad of [0, -12]) {
        let caught: unknown = null;
        try {
          optimalPastureDimensions(bad);
        } catch (err) {
          caught = err;
        }
        expect(caught).toBeInstanceOf(Error);
        expect((caught as Error).message).not.toMatch(/TODO/);
      }
    });
  });
});
