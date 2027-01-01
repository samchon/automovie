import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";

import { GARMENT_CHANNEL } from "./GARMENT_CHANNEL.ts";

/** Read the synchronous compiler requests of one counted trial. Only unmarked trials give comparison times. */
export function traceGarment<T>(
  run: () => T,
  refusedBeforeWeight?: (value: T) => boolean,
): { value: T; stages: traceGarment.IStage[] } {
  const events: { event: Event; time: number }[] = [];
  const record = (event: unknown): void => {
    events.push({ event: event as Event, time: performance.now() });
  };
  const marks = channel(GARMENT_CHANNEL);
  marks.subscribe(record);
  let value: T;
  try {
    value = run();
  } finally {
    marks.unsubscribe(record);
  }
  const stages: traceGarment.IStage[] = [];
  let active: traceGarment.IStage | undefined;
  let start = 0;
  for (const { event, time } of events) {
    if (event.kind === "begin") {
      assert(!active, "Overlapping garment stages");
      active =
        { phase: event.phase, steps: 0, sweeps: 0, rounds: 0, looks: [], frames: [], diagnosticMs: 0 };
      start = time;
      continue;
    }
    assert(active, "Garment work outside a stage");
    switch (event.kind) {
      case "end":
        assert.equal(active.phase, event.phase, "Mismatched garment stages");
        active.diagnosticMs = time - start;
        if (event.gap !== undefined) active.gap = event.gap;
        if (event.extension !== undefined) active.extension = event.extension;
        stages.push(active);
        active = undefined;
        break;
      case "look":
        active.looks.push(event.movement);
        break;
      case "frame":
        active.steps += event.steps;
        active.frames.push(event.movement);
        break;
      case "sweep":
        ++active.sweeps;
        break;
      case "round":
        ++active.rounds;
        break;
    }
  }
  assert(!active, "Unfinished garment stage");
  assert(
    stages.some(({ phase }) => phase === "weight") || refusedBeforeWeight?.(value),
    "No garment was weighed",
  );
  return { value, stages };
}

/** Measurements from one counted garment trial. */
export declare namespace traceGarment {
  export type Phase = "sewing" | "weight" | "carry" | "settle" | "check";

  export interface IStage {
    phase: Phase;
    /** Accepted time steps, including both halves when the first step is split. */
    steps: number;
    sweeps: number;
    rounds: number;
    /** Largest particle displacements in metres. The first static look has no predecessor. */
    looks: (number | null)[];
    frames: number[];
    gap?: number;
    extension?: number;
    diagnosticMs: number;
  }
}

type Event =
  | { kind: "begin"; phase: traceGarment.Phase }
  | { kind: "end"; phase: traceGarment.Phase; gap?: number; extension?: number }
  | { kind: "look"; movement: number | null }
  | { kind: "frame"; movement: number; steps: number }
  | { kind: "sweep" | "round" };
