"use client";

import {
  Eraser,
  PenLine,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  INK_VIEWBOX_HEIGHT,
  INK_VIEWBOX_WIDTH,
  inkStrokeToPath,
} from "@/components/quiz/ink-renderer";
import { createQuizId } from "@/lib/quiz/id";
import type { InkPoint, InkStroke } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useRef, useState } from "react";

type Tool = "pen" | "eraser";
const PEN_WIDTHS = [12, 22, 36] as const;

export function HandwritingCanvas({
  initialStrokes = [],
  disabled = false,
  onChange,
}: {
  initialStrokes?: InkStroke[];
  disabled?: boolean;
  onChange: (strokes: InkStroke[]) => void;
}) {
  const [strokes, setStrokes] = useState<InkStroke[]>(initialStrokes);
  const [redoStack, setRedoStack] = useState<InkStroke[]>([]);
  const [tool, setTool] = useState<Tool>("pen");
  const [penWidth, setPenWidth] = useState<(typeof PEN_WIDTHS)[number]>(22);
  const canvasRef = useRef<SVGSVGElement>(null);
  const strokesRef = useRef(strokes);
  const activeStrokeId = useRef<string | null>(null);
  const erasing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || disabled) return;
    const preventScroll = (event: TouchEvent) => event.preventDefault();
    canvas.addEventListener("touchmove", preventScroll, { passive: false });
    return () => canvas.removeEventListener("touchmove", preventScroll);
  }, [disabled]);

  const commit = useCallback(
    (next: InkStroke[], clearRedo = true) => {
      strokesRef.current = next;
      setStrokes(next);
      if (clearRedo) setRedoStack([]);
      onChange(next);
    },
    [onChange],
  );

  const toPoint = useCallback(
    (event: React.PointerEvent<SVGSVGElement>): InkPoint => {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      const pressure = event.pressure > 0 ? event.pressure : 0.5;
      return [x, y, pressure, Date.now()];
    },
    [],
  );

  const eraseAt = useCallback(
    (point: InkPoint) => {
      const radius = 0.035;
      const next = strokesRef.current.filter(
        (stroke) =>
          !stroke.points.some(
            ([x, y]) => Math.hypot(x - point[0], y - point[1]) < radius,
          ),
      );
      if (next.length !== strokesRef.current.length) commit(next);
    },
    [commit],
  );

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = toPoint(event);

    if (tool === "eraser") {
      erasing.current = true;
      eraseAt(point);
      return;
    }

    const id = createQuizId();
    activeStrokeId.current = id;
    commit([
      ...strokesRef.current,
      { id, width: penWidth, points: [point] },
    ]);
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    event.preventDefault();
    const point = toPoint(event);
    if (tool === "eraser" && erasing.current) {
      eraseAt(point);
      return;
    }
    if (!activeStrokeId.current) return;

    const next = strokesRef.current.map((stroke) =>
      stroke.id === activeStrokeId.current
        ? { ...stroke, points: [...stroke.points, point] }
        : stroke,
    );
    commit(next, false);
  };

  const handlePointerEnd = () => {
    activeStrokeId.current = null;
    erasing.current = false;
  };

  const undo = () => {
    if (disabled || strokesRef.current.length === 0) return;
    const removed = strokesRef.current.at(-1);
    if (!removed) return;
    setRedoStack((current) => [...current, removed]);
    commit(strokesRef.current.slice(0, -1), false);
  };

  const redo = () => {
    if (disabled || redoStack.length === 0) return;
    const restored = redoStack.at(-1);
    if (!restored) return;
    const next = [...strokesRef.current, restored];
    strokesRef.current = next;
    setStrokes(next);
    setRedoStack((current) => current.slice(0, -1));
    onChange(next);
  };

  const clear = () => {
    if (disabled || strokesRef.current.length === 0) return;
    setRedoStack(strokesRef.current);
    commit([], false);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToolButton
          active={tool === "pen"}
          disabled={disabled}
          label="ペン"
          onClick={() => setTool("pen")}
        >
          <PenLine aria-hidden="true" size={18} />
        </ToolButton>
        <ToolButton
          active={tool === "eraser"}
          disabled={disabled}
          label="消しゴム"
          onClick={() => setTool("eraser")}
        >
          <Eraser aria-hidden="true" size={18} />
        </ToolButton>
        {tool === "pen" ? (
          <div aria-label="ペンの太さ" className="pen-width-picker" role="group">
            {PEN_WIDTHS.map((width, index) => (
              <button
                aria-label={`ペンの太さ ${["細い", "普通", "太い"][index]}`}
                aria-pressed={penWidth === width}
                className={cn(penWidth === width && "active")}
                key={width}
                onClick={() => setPenWidth(width)}
                type="button"
              >
                {["細", "中", "太"][index]}
              </button>
            ))}
          </div>
        ) : null}
        <span className="mx-1 h-7 w-px bg-slate-200" />
        <IconButton disabled={disabled || strokes.length === 0} label="元に戻す" onClick={undo}>
          <Undo2 aria-hidden="true" size={18} />
        </IconButton>
        <IconButton disabled={disabled || redoStack.length === 0} label="やり直す" onClick={redo}>
          <Redo2 aria-hidden="true" size={18} />
        </IconButton>
        <IconButton disabled={disabled || strokes.length === 0} label="全消去" onClick={clear}>
          <Trash2 aria-hidden="true" size={18} />
        </IconButton>
        <div className="ml-auto hidden items-center gap-2 text-xs font-bold text-slate-400 sm:flex">
          <RotateCcw aria-hidden="true" size={14} />
          横向きでも自動調整
        </div>
      </div>

      <div className="answer-canvas-shell">
        <svg
          aria-label="回答を書く手書きパネル"
          className={cn(
            "answer-canvas",
            tool === "eraser" && "cursor-cell",
            disabled && "pointer-events-none opacity-70",
          )}
          onPointerCancel={handlePointerEnd}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          preserveAspectRatio="none"
          ref={canvasRef}
          role="application"
          viewBox={`0 0 ${INK_VIEWBOX_WIDTH} ${INK_VIEWBOX_HEIGHT}`}
        >
          {strokes.map((stroke) => (
            <path
              d={inkStrokeToPath(stroke)}
              fill="#101827"
              key={stroke.id}
            />
          ))}
        </svg>
        {strokes.length === 0 && !disabled ? (
          <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm font-bold text-slate-300 sm:text-base">
            ここに大きく書いてください
          </p>
        ) : null}
      </div>
    </div>
  );
}

function ToolButton({
  active,
  children,
  disabled,
  label,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  disabled: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-black transition",
        active
          ? "border-slate-950 bg-slate-950 text-white"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-400",
      )}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
      {label}
    </button>
  );
}

function IconButton({
  children,
  disabled,
  label,
  onClick,
}: {
  children: React.ReactNode;
  disabled: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-30"
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  );
}
