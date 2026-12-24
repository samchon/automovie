import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IFlightPieces } from "../free-flight/IFlightPieces";
import type { IFlightWay } from "../free-flight/IFlightWay";
import { STATE } from "../free-flight/STATE";
import { prepareForcedWay } from "../free-flight/prepareForcedWay";
import { prepareFreeWay } from "../free-flight/prepareFreeWay";
import { writeFlightPieces } from "../free-flight/writeFlightPieces";
import { writeRoot } from "../free-flight/writeRoot";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { listNearPairs } from "./listNearPairs";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { sampleState } from "./sampleState";
import { tellInside } from "./tellInside";

/** Share of the tolerance by which a cubic through two states that follow each other may miss the flight. */
const SHARE: number = 1 / 20;

/**
 * Move free bodies through a stretch in which nothing is near them, each by its flight.
 *
 * Under its weight alone a body has a way that is a formula, and its turning follows from a momentum that
 * stays. So a top that turns fast keeps its attitude, where small steps would turn it too slowly. Forces
 * that depend on place and speed are followed with an error that is measured.
 *
 * Small steps go on from its end when something comes near, and look back over nothing.
 *
 * @param from The state at the begin.
 * @param budget Operations that are left. They are counted down.
 * @returns `null` when a body is joined to something, may meet something in this time, has a tie that gives
 *   way in it, or cannot be followed. Then the stretch is stepped.
 */
export function flyFrame(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
  budget: { left: number },
): ILooseFrame | null {
  const { masses, rigids, joints, solids, movers, carriers, distance, angle, props: { gravity } } = one;
  if (
    rigids.length === 0 ||
    masses.length > 0 ||
    joints.some(({ off }) => off === null) ||
    rigids.some((
    { watch },
  ) => watch) ||
    span.system.holds.some((
    node,
  ) => node >= 0)
  )
    return null;
  if (start === span.start && span.pushes.length > 0) return null;
  if (budget.left < WORK * rigids.length) return null;
  const frames: readonly Float64Array[] = solids.map((
    { rigid, shift },
    solid,
  ) =>
    (rigid < 0 ? readMover(movers[carriers[solid]], null, start, "right") : readRigidFrame(one, from.rigids, rigid, start, shift)));
  const near = listNearPairs(one, span, from, frames, start, end - start);
  if (near.meets.length > 0) return null;

  // Over a second the errors of all stretches add up to no more than the tolerance.
  const part: number = Math.min(1, end - start);
  const ways: IFlightWay[] = [];
  const seconds: Set<number> = new Set([end]);
  for (const [number, { mass, shape }] of rigids.entries()) {
    const own: Float64Array = from.rigids.slice(
      STATE * number,
      STATE * (number + 1),
    );
    const outside = span.outside[number];
    const way: IFlightWay | null = outside
      ? prepareForcedWay(
          shape,
          mass,
          gravity,
          outside,
          own,
          start,
          end,
          part * distance,
          part * angle,
        )
      : prepareFreeWay(shape, gravity, own, start, end, part * angle);
    const written: IFlightPieces | null = way && way.end === end
      ? writeFlightPieces(shape, way, SHARE * distance, SHARE * angle)
      : null;
    if (!way || !written) return null;
    ways.push(way);
    for (const second of written.place.times)
      if (
      second > start &&
      second < end
    )
      seconds.add(second);
  }
  const marks: readonly number[] = [...seconds].sort((a, b) => a - b);

  const states: ILooseState[] = [];
  for (const [at, second] of marks.entries()) {
    const now: Float64Array = new Float64Array(from.rigids.length);
    for (const [number, way] of ways.entries()) {
      const own: Float64Array = new Float64Array(STATE);
      way.read(second, own);
      now.set(own, STATE * number);
    }
    // A force that jumps at the end belongs to what comes behind it.
    const stop: number = second === end
      ? Math3.adjacentFloat64(end, false)
      : second;
    for (const [number, { shape }] of rigids.entries())
      for (
        const { type, statement, over } of
        span.outside[number]?.limits ??
        []
      )
        if (
          type === "parts" &&
          !from.gone.includes(statement) &&
          over(stop, writeRoot(shape, stop, now.subarray(STATE * number, STATE * (number + 1)), 1)) > 0
        )
          return null;
    const before: Float64Array = at === 0 ? from.rigids : states[at - 1].rigids;
    const momenta: Float64Array = readMomenta(rigids, now, stop);
    const length: number = second - (at === 0 ? start : marks[at - 1]);
    states.push({
      ...from,
      rigids: now,
      rigidsBefore: now,
      momenta,
      momentaBefore: momenta,
      step: 0,
      calm: 0,
      spots: [],
      loosed: new Set(),
      gains: Float64Array.from({ length: 6 * rigids.length }, (_, k) => {
        const own: number = STATE * Math.floor(k / 6) + 7 + (k % 6);
        return (now[own] - before[own]) / length;
      }),
    });
  }
  budget.left -= WORK * rigids.length;
  const steps: readonly ILooseStep[] = states.map((state, at) => ({
    second: marks[at],
    length: marks[at] - (at === 0 ? start : marks[at - 1]),
    state,
    touches: [],
    laps: [],
    unlapped: [],
    hits: [],
    strikes: [],
    loads: [],
    pushes: [],
    changed: false,
    error: 0,
    way: 0,
    depth: 0,
    parted: [],
    dropped: [],
    snapped: [],
    loosened: [],
    freed: [],
  }));
  for (const step of steps) tellInside(one, step);
  return {
    start,
    end,
    count: marks.length,
    steps,
    cases: steps.map(() => one),
    cuts: [],
    growth: null,
    one,
    span,
    depth: 0,
    fault: null,
    state: states[states.length - 1],
    states: [
      sampleState(one, from, start, "right"),
      ...steps.map(({ state, second }) => sampleState(one, state, second, "left")),
    ],
  };
}

/** Operations for one body in a frame, as they are counted for the rounds of a step. */
const WORK: number = 2_000;
