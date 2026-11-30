function roundTo2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export const Calculator = {
  multiply(...numbers: number[]): number {
    return numbers.reduce((acc, n) => acc * n, 1);
  },

  add(...numbers: number[]): number {
    return numbers.reduce((acc, n) => acc + n, 0);
  },

  subtract(...numbers: number[]): number {
    if (numbers.length < 2) {
      throw new Error('Subtract requires at least two numbers.');
    }
    return numbers.slice(1).reduce((acc, n) => acc - n, numbers[0]);
  },

  divide(...numbers: number[]): number {
    if (numbers.length < 2) {
      throw new Error('At least two numbers are required for division.');
    }
    return numbers.slice(1).reduce((acc, n) => {
      if (n === 0) throw new Error('Division by zero is not allowed.');
      return acc / n;
    }, numbers[0]);
  },

  discount(amount: number, percent: number): number {
    if (amount < 0) throw new Error('Amount cannot be negative.');
    if (percent < 0) throw new Error('Percent cannot be negative.');
    return roundTo2(amount - (amount * percent) / 100);
  },

  getPercent(amount: number, price: number): number {
    if (price <= 0) throw new Error('Price must be positive.');
    return (amount / price) * 100;
  },

  taxation(amount: number, percent: number): number {
    if (amount < 0) throw new Error('Amount cannot be negative.');
    if (percent < 0) throw new Error('Percent cannot be negative.');
    return roundTo2(amount + (amount * percent) / 100);
  },
};
