import {
  INK_VIEWBOX_HEIGHT,
  INK_VIEWBOX_WIDTH,
  inkStrokeToPath,
} from "@/components/quiz/ink-renderer";
import type { InkStroke } from "@/lib/quiz/types";

const OUTPUT_WIDTH = 1024;
const OUTPUT_HEIGHT = 768;

export async function strokesToPngDataUrl(strokes: InkStroke[]) {
  const paths = strokes
    .map((stroke) => `<path d="${inkStrokeToPath(stroke)}" fill="#000000"/>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${OUTPUT_WIDTH}" height="${OUTPUT_HEIGHT}" viewBox="0 0 ${INK_VIEWBOX_WIDTH} ${INK_VIEWBOX_HEIGHT}" preserveAspectRatio="xMidYMid meet"><rect width="100%" height="100%" fill="#ffffff"/>${paths}</svg>`;
  const objectUrl = URL.createObjectURL(
    new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
  );

  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_WIDTH;
    canvas.height = OUTPUT_HEIGHT;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is unavailable");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    context.drawImage(image, 0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
