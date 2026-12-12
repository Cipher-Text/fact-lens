import qrcode from 'qrcode-generator';

/**
 * A QR code for `value`, drawn as an SVG with no script and no image request: the text never leaves the page. Scanners
 * need dark modules on a light ground whatever the theme, so the colours are fixed here on purpose (the one place the
 * newsroom does not follow the theme variables). The four-module quiet zone around it is part of the standard.
 */
export function QrCode({ value, label, size = 192 }: { value: string; label: string; size?: number }) {
  const qr = qrcode(0, 'M');
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  const quiet = 4;
  const side = count + quiet * 2;
  const cells: React.ReactNode[] = [];
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) cells.push(<rect key={`${row}-${col}`} x={col + quiet} y={row + quiet} width={1} height={1} />);
    }
  }
  return (
    <svg
      role="img" aria-label={label} viewBox={`0 0 ${side} ${side}`} width={size} height={size}
      shapeRendering="crispEdges" className="rounded border border-line bg-white text-black"
    >
      <rect width={side} height={side} fill="#fff" />
      <g fill="#000">{cells}</g>
    </svg>
  );
}
