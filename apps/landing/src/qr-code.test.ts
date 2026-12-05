import { describe, expect, it } from 'vitest';

import { APP_URLS } from './config.ts';
import { encodeQrMatrix } from './qr-code.ts';

describe('encodeQrMatrix', () => {
  it('encodes the Customer PWA URL into a valid Version 4 (33x33) QR matrix', () => {
    const matrix = encodeQrMatrix(APP_URLS.client);
    const n = matrix.length;

    expect(n).toBe(33);
    expect(matrix.every((row) => row.length === n)).toBe(true);

    // Top-left 7x7 finder outer border and 3x3 center must be dark.
    expect(matrix[0]![0]).toBe(true);
    expect(matrix[0]![6]).toBe(true);
    expect(matrix[6]![0]).toBe(true);
    expect(matrix[3]![3]).toBe(true);
    expect(matrix[1]![1]).toBe(false);

    // Top-right and bottom-left finders.
    expect(matrix[0]![n - 1]).toBe(true);
    expect(matrix[3]![n - 4]).toBe(true);
    expect(matrix[n - 1]![0]).toBe(true);
    expect(matrix[n - 4]![3]).toBe(true);

    // Dark module at (n - 8, 8).
    expect(matrix[n - 8]![8]).toBe(true);

    // Alternating timing pattern along row 6 and col 6.
    for (let i = 8; i < n - 8; i++) {
      expect(matrix[6]![i]).toBe(i % 2 === 0);
      expect(matrix[i]![6]).toBe(i % 2 === 0);
    }
  });

  it('throws when payload exceeds Version 8 capacity', () => {
    expect(() => encodeQrMatrix('a'.repeat(200))).toThrow(RangeError);
  });
});
