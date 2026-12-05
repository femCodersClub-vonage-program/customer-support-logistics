// Minimal ISO/IEC 18004 QR Code encoder (Byte mode, Error Correction Level M, Versions 1–8).
// Zero external dependencies so static builds stay self-contained for GitHub Pages.

interface VersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: readonly [count: number, dataWords: number][];
  alignments: readonly number[];
}

// Level M specifications from ISO/IEC 18004 Table 9 & Annex E.
const VERSIONS: readonly VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 16, ecPerBlock: 10, blocks: [[1, 16]], alignments: [] },
  {
    version: 2,
    size: 25,
    dataCodewords: 28,
    ecPerBlock: 16,
    blocks: [[1, 28]],
    alignments: [6, 18],
  },
  {
    version: 3,
    size: 29,
    dataCodewords: 44,
    ecPerBlock: 26,
    blocks: [[1, 44]],
    alignments: [6, 22],
  },
  {
    version: 4,
    size: 33,
    dataCodewords: 64,
    ecPerBlock: 18,
    blocks: [[2, 32]],
    alignments: [6, 26],
  },
  {
    version: 5,
    size: 37,
    dataCodewords: 86,
    ecPerBlock: 24,
    blocks: [[2, 43]],
    alignments: [6, 30],
  },
  {
    version: 6,
    size: 41,
    dataCodewords: 108,
    ecPerBlock: 16,
    blocks: [[4, 27]],
    alignments: [6, 34],
  },
  {
    version: 7,
    size: 45,
    dataCodewords: 124,
    ecPerBlock: 18,
    blocks: [[4, 31]],
    alignments: [6, 22, 38],
  },
  {
    version: 8,
    size: 49,
    dataCodewords: 154,
    ecPerBlock: 22,
    blocks: [
      [2, 38],
      [2, 39],
    ],
    alignments: [6, 24, 42],
  },
];

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d).
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let value = 1;

  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = value;
    GF_LOG[value] = i;
    value <<= 1;

    if (value & 0x100) {
      value ^= 0x11d;
    }
  }

  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255] ?? 0;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) {
    return 0;
  }

  return GF_EXP[(GF_LOG[a] ?? 0) + (GF_LOG[b] ?? 0)] ?? 0;
}

function reedSolomonGenerator(degree: number): Uint8Array {
  let poly: Uint8Array<ArrayBufferLike> = new Uint8Array([1]);

  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i] ?? 1;

    for (let j = 0; j < poly.length; j++) {
      next[j] = (next[j] ?? 0) ^ (poly[j] ?? 0);
      next[j + 1] = (next[j + 1] ?? 0) ^ gfMul(poly[j] ?? 0, factor);
    }

    poly = next;
  }

  return poly;
}

function reedSolomonRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = reedSolomonGenerator(ecCount);
  const rem = new Uint8Array(ecCount);

  for (const byte of data) {
    const factor = byte ^ (rem[0] ?? 0);

    for (let j = 0; j < ecCount - 1; j++) {
      rem[j] = (rem[j + 1] ?? 0) ^ gfMul(gen[j + 1] ?? 0, factor);
    }

    rem[ecCount - 1] = gfMul(gen[ecCount] ?? 0, factor);
  }

  return rem;
}

function encodeDataCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) {
      bits.push((value >>> i) & 1);
    }
  };

  // Byte mode indicator (0100) + 8-bit character count (valid for versions 1–9).
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);

  for (const byte of bytes) {
    pushBits(byte, 8);
  }

  const capacityBits = spec.dataCodewords * 8;
  const terminator = Math.min(4, capacityBits - bits.length);

  pushBits(0, terminator);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const out = new Uint8Array(spec.dataCodewords);

  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;

    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | (bits[i + b] ?? 0);
    }

    out[i >> 3] = byte;
  }

  const pads = [0xec, 0x11];
  let padIdx = 0;

  for (let i = bits.length >> 3; i < spec.dataCodewords; i++) {
    out[i] = pads[padIdx % 2] ?? 0xec;
    padIdx += 1;
  }

  return out;
}

function interleaveCodewords(data: Uint8Array, spec: VersionSpec): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (const [count, length] of spec.blocks) {
    for (let i = 0; i < count; i++) {
      const slice = data.subarray(offset, offset + length);
      offset += length;
      dataBlocks.push(slice);
      ecBlocks.push(reedSolomonRemainder(slice, spec.ecPerBlock));
    }
  }

  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  const result: number[] = [];

  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) {
        result.push(block[i] ?? 0);
      }
    }
  }

  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const block of ecBlocks) {
      result.push(block[i] ?? 0);
    }
  }

  return Uint8Array.from(result);
}

function formatBitsForMask(mask: number): number {
  // Error correction level M = 00
  const data = (0b00 << 3) | mask;
  let rem = data << 10;

  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0b10100110111 << (i - 10);
    }
  }

  return ((data << 10) | rem) ^ 0b101010000010010;
}

function versionInfoBits(version: number): number {
  let rem = version << 12;

  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0b1111100100101 << (i - 12);
    }
  }

  return (version << 12) | rem;
}

function maskBit(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function penaltyScore(grid: boolean[][]): number {
  const n = grid.length;
  let score = 0;

  // Rule 1: runs of 5+ same-colored modules in rows & columns.
  for (let r = 0; r < n; r++) {
    let rowRun = 1;
    let colRun = 1;

    for (let c = 1; c < n; c++) {
      if (grid[r]?.[c] === grid[r]?.[c - 1]) {
        rowRun += 1;
        if (rowRun === 5) score += 3;
        else if (rowRun > 5) score += 1;
      } else {
        rowRun = 1;
      }

      if (grid[c]?.[r] === grid[c - 1]?.[r]) {
        colRun += 1;
        if (colRun === 5) score += 3;
        else if (colRun > 5) score += 1;
      } else {
        colRun = 1;
      }
    }
  }

  // Rule 2: 2x2 blocks of the same color.
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = grid[r]?.[c];
      if (v === grid[r]?.[c + 1] && v === grid[r + 1]?.[c] && v === grid[r + 1]?.[c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 4: balance of dark modules.
  let dark = 0;

  for (const row of grid) {
    for (const cell of row) {
      if (cell) dark += 1;
    }
  }

  const percent = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(percent - 50) / 5) * 10;

  return score;
}

function buildBaseMatrix(spec: VersionSpec): { modules: boolean[][]; reserved: boolean[][] } {
  const n = spec.size;
  const modules = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const reserved = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  const setFunction = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= n || c < 0 || c >= n) {
      return;
    }

    modules[r]![c] = dark;
    reserved[r]![c] = true;
  };

  // Finder patterns + separators (top-left, top-right, bottom-left).
  const finderCoords: readonly [number, number][] = [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ];

  for (const [fr, fc] of finderCoords) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunction(fr + dr, fc + dc, inside && (border || center));
      }
    }
  }

  // Timing patterns.
  for (let i = 8; i < n - 8; i++) {
    const dark = i % 2 === 0;
    setFunction(6, i, dark);
    setFunction(i, 6, dark);
  }

  // Alignment patterns.
  for (const ar of spec.alignments) {
    for (const ac of spec.alignments) {
      if (reserved[ar]?.[ac]) {
        continue;
      }

      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunction(ar + dr, ac + dc, dark);
        }
      }
    }
  }

  // Reserve format info areas & dark module.
  for (let i = 0; i < 9; i++) {
    if (!reserved[8]?.[i]) setFunction(8, i, false);
    if (!reserved[i]?.[8]) setFunction(i, 8, false);
  }

  for (let i = 0; i < 8; i++) {
    setFunction(8, n - 1 - i, false);
    setFunction(n - 1 - i, 8, false);
  }

  setFunction(n - 8, 8, true);

  // Version information blocks for version >= 7.
  if (spec.version >= 7) {
    const vBits = versionInfoBits(spec.version);

    for (let i = 0; i < 18; i++) {
      const dark = Boolean((vBits >>> i) & 1);
      const a = Math.floor(i / 3);
      const b = n - 11 + (i % 3);
      setFunction(a, b, dark);
      setFunction(b, a, dark);
    }
  }

  return { modules, reserved };
}

function applyFormatBits(modules: boolean[][], mask: number): void {
  const n = modules.length;
  const bits = formatBitsForMask(mask);

  for (let i = 0; i < 15; i++) {
    const dark = Boolean((bits >>> i) & 1);

    // First copy around top-left finder.
    if (i < 6) modules[i]![8] = dark;
    else if (i < 8) modules[i + 1]![8] = dark;
    else modules[n - 15 + i]![8] = dark;

    // Second copy across bottom-left / top-right.
    if (i < 8) modules[8]![n - 1 - i] = dark;
    else if (i < 9) modules[8]![15 - i] = dark;
    else modules[8]![14 - i] = dark;
  }
}

export function encodeQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  // Byte mode overhead is 4 (mode) + 8 (length) = 12 bits -> 2 bytes minimum.
  const spec = VERSIONS.find((v) => bytes.length + 2 <= v.dataCodewords);

  if (!spec) {
    throw new RangeError(`QR payload exceeds supported length (${bytes.length} bytes)`);
  }

  const data = encodeDataCodewords(bytes, spec);
  const codewords = interleaveCodewords(data, spec);
  const { modules: base, reserved } = buildBaseMatrix(spec);
  const n = spec.size;

  // Place data bits in upward/downward two-column zigzag.
  let bitIndex = 0;
  let upward = true;

  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) {
      right = 5;
    }

    for (let step = 0; step < n; step++) {
      const row = upward ? n - 1 - step : step;

      for (const col of [right, right - 1]) {
        if (reserved[row]?.[col]) {
          continue;
        }

        const byteIdx = bitIndex >> 3;
        const bit =
          byteIdx < codewords.length
            ? Boolean(((codewords[byteIdx] ?? 0) >>> (7 - (bitIndex & 7))) & 1)
            : false;

        base[row]![col] = bit;
        bitIndex += 1;
      }
    }

    upward = !upward;
  }

  let bestMask = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestGrid = base;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row, r) =>
      row.map((val, c) => (!reserved[r]?.[c] && maskBit(mask, r, c) ? !val : val)),
    );

    applyFormatBits(candidate, mask);
    const score = penaltyScore(candidate);

    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestGrid = candidate;
    }
  }

  void bestMask;

  return bestGrid;
}
