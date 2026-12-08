import { getStroke } from "perfect-freehand";
import type { InkStroke } from "@/lib/quiz/types";

export const INK_VIEWBOX_WIDTH = 1000;
export const INK_VIEWBOX_HEIGHT = 600;

function average(a: number, b: number) {
  return (a + b) / 2;
}

// Adapted from the MIT-licensed perfect-freehand React example.
export function getSvgPathFromStroke(points: number[][], closed = true) {
  const length = points.length;
  if (length < 4) return "";

  const first = points[0];
  const second = points[1];
  const third = points[2];
  let result = `M${first[0].toFixed(2)},${first[1].toFixed(2)} Q${second[0].toFixed(2)},${second[1].toFixed(2)} ${average(
    second[0],
    third[0],
  ).toFixed(2)},${average(second[1], third[1]).toFixed(2)} T`;

  for (let index = 2; index < length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    result += `${average(current[0], next[0]).toFixed(2)},${average(
      current[1],
      next[1],
    ).toFixed(2)} `;
  }

  if (closed) result += "Z";
  return result;
}

export function inkStrokeToPath(stroke: InkStroke) {
  const points = stroke.points.map(([x, y, pressure]) => [
    x * INK_VIEWBOX_WIDTH,
    y * INK_VIEWBOX_HEIGHT,
    pressure,
  ]);
  if (points.length === 1) {
    const [x, y, pressure] = points[0];
    const radius = (stroke.width * Math.max(pressure, 0.35)) / 2;
    return `M${(x - radius).toFixed(2)},${y.toFixed(2)}a${radius.toFixed(2)},${radius.toFixed(2)} 0 1,0 ${(radius * 2).toFixed(2)},0a${radius.toFixed(2)},${radius.toFixed(2)} 0 1,0 ${(-radius * 2).toFixed(2)},0`;
  }
  const outline = getStroke(points, {
    size: stroke.width,
    thinning: 0.4,
    smoothing: 0.65,
    streamline: 0.45,
    simulatePressure: points.every((point) => point[2] === 0.5),
    start: { cap: true },
    end: { cap: true },
  });
  return getSvgPathFromStroke(outline);
}

export function InkPreview({
  strokes,
  color = "currentColor",
  className,
}: {
  strokes: InkStroke[];
  color?: string;
  className?: string;
}) {
  return (
    <svg
      aria-label="手書き回答"
      className={className}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      viewBox={`0 0 ${INK_VIEWBOX_WIDTH} ${INK_VIEWBOX_HEIGHT}`}
    >
      {strokes.map((stroke) => (
        <path d={inkStrokeToPath(stroke)} fill={color} key={stroke.id} />
      ))}
    </svg>
  );
}
