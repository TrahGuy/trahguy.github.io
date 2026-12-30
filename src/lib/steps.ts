// Footprints along a line on the page: someone walks from its first point to its last.
export type Point = readonly [x: number, y: number];

export interface Step {
  x: number;      // the middle of the print, in the line's own units
  y: number;
  turn: number;   // where the toes point, in degrees clockwise from the top of the page
  left: boolean;  // the left foot
}

const round = (n: number) => Math.round(n * 100) / 100;

/** The smooth curve through the points (Catmull-Rom), as many short straight pieces. */
function curve(line: readonly Point[]): Point[] {
  const beyond = ([ax, ay]: Point, [bx, by]: Point): Point => [2 * ax - bx, 2 * ay - by];
  const p = [beyond(line[0], line[1]), ...line, beyond(line.at(-1)!, line.at(-2)!)];
  const at = (i: number, t: number, k: 0 | 1) => {
    const [a, b, c, d] = [p[i][k], p[i + 1][k], p[i + 2][k], p[i + 3][k]];
    return (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) / 2;
  };
  const pieces = line.slice(1).flatMap((_, i) => Array.from({ length: 60 }, (_, j): Point => [at(i, j / 60, 0), at(i, j / 60, 1)]));
  return [...pieces, line.at(-1)!];
}

/** `n` prints, evenly spaced along the line, the left foot first; `apart` is how far each foot falls from its middle. */
export function steps(line: readonly Point[], n: number, apart: number): Step[] {
  const path = curve(line);
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const result: Step[] = [];
  let piece = 0, before = 0;
  for (let i = 0; i < n; i++) {
    const along = (i + 0.5) * total / n;
    while (before + lengths[piece] < along) before += lengths[piece++];
    const [[ax, ay], [bx, by]] = [path[piece], path[piece + 1]];
    const [dx, dy, part] = [(bx - ax) / lengths[piece], (by - ay) / lengths[piece], (along - before) / lengths[piece]];
    const left = i % 2 === 0;
    const side = left ? apart : -apart;   // y runs down the page, so the walker's left is (dy, -dx)
    result.push({ x: round(ax + (bx - ax) * part + dy * side), y: round(ay + (by - ay) * part - dx * side),
      turn: Math.round(Math.atan2(dx, -dy) * 180 / Math.PI), left });
  }
  return result;
}
