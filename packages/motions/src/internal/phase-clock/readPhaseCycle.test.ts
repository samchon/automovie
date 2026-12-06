import { AutoMovieEngineMotionCycle } from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionPhasesCycleSpan,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { readPhaseCycle } from "./readPhaseCycle";

const TURN: IAutoMovieMotionCycle = AutoMovieEngineMotionCycle.prepareFromTime({
  name: "turn",
  start: 0,
  frequency: 1,
});

/** A still entity `wheel` that publishes the cycle `turn` alone. */
const WHEEL: IAutoMovieMotionEntityReader = {
  entity: "wheel",
  root: (): IAutoMovieRigidTransform => ORIGIN,
  link: () => (): IAutoMovieRigidTransform => ORIGIN,
  site: () => (): IAutoMovieRigidTransform => ORIGIN,
  segment: () => (): IAutoMovieRigidTransform => ORIGIN,
  rate: () => () => null,
  cycle: (name: string): IAutoMovieMotionCycle | undefined => (name === "turn" ? TURN : undefined),
  instant: (): undefined => undefined,
  claims: () => [],
  restsThrough: (): boolean => false,
};

let alone: IAutoMovieMotionHumanActionContext;
let beside: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  const { entity: _, ...rest }: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  alone = rest;
  beside = { ...rest, entity: (): IAutoMovieMotionEntityReader => WHEEL };
});

function span(cycle: string, start: number, end: number): IAutoMovieMotionPhasesCycleSpan {
  return { type: "cycle", entity: "wheel", cycle, start, end };
}

function refuses(kind: string, axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === kind && error.axis === axis;
}

test("reads the cycle the span's entity publishes", () => {
  assert.equal(readPhaseCycle(beside, "a", span("turn", 0, 0.5)), TURN);
});

test("refuses a span that does not close after it opens, on its end", () => {
  assert.throws((): unknown => readPhaseCycle(beside, "a", span("turn", 0.5, 0.5)), refuses("parameter", "a.end"));
  assert.throws((): unknown => readPhaseCycle(beside, "a", span("turn", 0.5, 0.25)), refuses("parameter", "a.end"));
});

test("refuses a cycle no entity publishes as a participant", () => {
  assert.throws((): unknown => readPhaseCycle(beside, "a", span("spin", 0, 0.5)), refuses("participant", "a"));
  assert.throws((): unknown => readPhaseCycle(alone, "a", span("turn", 0, 0.5)), refuses("participant", "a"));
});
