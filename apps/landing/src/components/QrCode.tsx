import { useMemo } from 'react';

import { encodeQrMatrix } from '../qr-code.ts';

interface QrCodeProps {
  value: string;
  label: string;
}

const QUIET_ZONE = 3;

export function QrCode({ value, label }: Readonly<QrCodeProps>) {
  const { size, pathData } = useMemo(() => {
    const matrix = encodeQrMatrix(value);
    const segments: string[] = [];

    for (let r = 0; r < matrix.length; r++) {
      const row = matrix[r]!;

      for (let c = 0; c < row.length; c++) {
        if (row[c]) {
          segments.push(`M${String(c + QUIET_ZONE)},${String(r + QUIET_ZONE)}h1v1h-1z`);
        }
      }
    }

    return {
      size: matrix.length + QUIET_ZONE * 2,
      pathData: segments.join(''),
    };
  }, [value]);

  return (
    <svg
      className="qr-code"
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} className="qr-code__bg" />
      <path d={pathData} className="qr-code__modules" />
    </svg>
  );
}
