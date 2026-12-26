"use client";

import { type KeyboardEvent, type PointerEvent, type ReactElement, type RefObject, useRef } from "react";

/** Degrees that the camera turns for one pixel of a drag. */
const DRAG: number = 0.4;

/** What the keys do to the camera: degrees sideways, degrees upwards and the factor of the distance. */
const KEYS: Readonly<Record<string, readonly [number, number, number]>> = {
  ArrowLeft: [-15, 0, 1],
  ArrowRight: [15, 0, 1],
  ArrowUp: [0, 10, 1],
  ArrowDown: [0, -10, 1],
  "+": [0, 0, 1 / 1.2],
  "=": [0, 0, 1 / 1.2],
  "-": [0, 0, 1.2],
};

/** A canvas whose picture turns by dragging and by the arrow keys. */
export function TurnedCanvas({ canvas, label, turn }: {
  canvas: RefObject<HTMLCanvasElement | null>;

  /** What the picture shows. */
  label: string;

  /** Turn the camera by degrees and change its distance by a factor. */
  turn: (azimuth: number, elevation: number, zoom: number) => void;
}): ReactElement {
  const from = useRef<{ x: number; y: number } | null>(null);

  function key(event: KeyboardEvent): void {
    const move = KEYS[event.key];
    if (move === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    turn(...move);
  }
  function drag(event: PointerEvent): void {
    if (from.current === null) return;
    turn((from.current.x - event.clientX) * DRAG, (event.clientY - from.current.y) * DRAG, 1);
    from.current = { x: event.clientX, y: event.clientY };
  }
  function release(): void {
    from.current = null;
  }
  return (
    <canvas
      ref={canvas}
      className="am-turned"
      tabIndex={0}
      role="img"
      aria-label={`${label}. Arrow keys look around, plus and minus zoom.`}
      onKeyDown={key}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        from.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={drag}
      onPointerUp={release}
      onPointerCancel={release}
    />
  );
}
