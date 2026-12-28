import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IFlightWay } from "../free-flight/IFlightWay";
import { STATE } from "../free-flight/STATE";
import { cutWay } from "../free-flight/cutWay";
import { fallFreely } from "../free-flight/fallFreely";
import { readWays } from "../free-flight/readWays";
import { writeRootInto } from "../free-flight/writeRootInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { WAY_SHARE } from "./WAY_SHARE";
import { countWayWork } from "./countWayWork";
import { listNearPairs } from "./listNearPairs";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { sampleState } from "./sampleState";
import { tellInside } from "./tellInside";
import { turnsEvenly } from "./turnsEvenly";

/**
 * Move free bodies through a stretch in which nothing is near them, each by its flight.
 *
 * Under its weight alone a body runs a parabola and turns evenly, where small steps would turn a fast one too slowly.
 * Forces that depend on place and speed are followed from picture to picture.
 *
 * Small steps go on from its end when something comes near, and look back over nothing.
 *
 * @param from The state at the begin.
 * @param budget Operations that are left. They are counted down.
 * @returns `null` when a body is joined to something, may meet something in this time, has a tie that gives
 *   way in it. Then the stretch is stepped.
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
    !turnsEvenly(one, from, start, end) ||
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
  const cost: number = countWayWork(span.meets.length, rigids.length, 0);
  if (budget.left < cost) return null;
  const frames: readonly Float64Array[] = solids.map((
    { rigid, shift },
    solid,
  ) =>
    (rigid < 0 ? readMover(movers[carriers[solid]], null, start, "right") : readRigidFrame(one, from.rigids, rigid, start, shift)));
  const near = listNearPairs(one, span, from, frames, start, end - start);
  if (near.meets.length > 0) return null;

  const ways: (readonly IFlightWay[])[] = [];
  const seconds: Set<number> = new Set([end]);
  for (const [number, { mass, shape }] of rigids.entries()) {
    const own: Float64Array = from.rigids.slice(
      STATE * number,
      STATE * (number + 1),
    );
    const flown: readonly IFlightWay[] = fallFreely(
      { body: shape, mass, gravity, outside: span.outside[number] ?? null },
      own,
      start,
      end,
    );
    ways.push(flown);
    for (const way of flown)
      for (
        const second of
        cutWay(shape, way, WAY_SHARE * distance, WAY_SHARE * angle)
      )
        if (second > start && second < end) seconds.add(second);
  }
  const dt: number = end - start;
  const checkSteps: number = Math.max(
    1,
    Math.ceil(Math.max(480, Math.min(960, 1 / one.time)) * dt - 1 / 1_024),
  );
  const endStop: number = Math3.adjacentFloat64(end, false);
  const probe: Float64Array = new Float64Array(STATE);
  const turnBuf: Float64Array = new Float64Array(9);
  const rootBuf: Float64Array = new Float64Array(STATE);
  const activeParts: {
    readonly number: number;
    readonly shapeBuf: Float64Array;
    readonly limits: readonly NonNullable<(typeof span.outside)[number]>["limits"][number][];
  }[] = [];
  for (let number: number = 0; number < rigids.length; ++number) {
    const limits = span.outside[number]?.limits;
    if (!limits || limits.length === 0) continue;
    const activeLimits = limits.filter(
      ({ type, statement }) => type === "parts" && !from.gone.includes(statement),
    );
    if (activeLimits.length === 0) continue;
    const { shape } = rigids[number]!;
    // turnsEvenly certified shape.stands(start, end), so the body shape is constant across [start, end].
    const shapeBuf: Float64Array = new Float64Array(15);
    shape.read(start, shapeBuf);
    const flown = ways[number]!;
    for (let turn: number = 1; turn <= checkSteps; ++turn) {
      const sampleAt: number =
        turn === checkSteps ? end : start + (dt * turn) / checkSteps;
      const evalAt: number = turn === checkSteps ? endStop : sampleAt;
      readWays(flown, sampleAt, probe);
      writeRootInto(shape, evalAt, probe, 1, shapeBuf, turnBuf, rootBuf, false);
      for (const { over } of activeLimits)
        if (over(evalAt, rootBuf) > 0) return null;
    }
    activeParts.push({ number, shapeBuf, limits: activeLimits });
  }
  const marks: readonly number[] = [...seconds].sort((a, b) => a - b);

  const states: ILooseState[] = [];
  for (const second of marks) {
    const now: Float64Array = new Float64Array(from.rigids.length);
    for (let number: number = 0; number < ways.length; ++number)
      readWays(
        ways[number]!,
        second,
        now.subarray(STATE * number, STATE * (number + 1)),
      );
    // A force that jumps at the end belongs to what comes behind it.
    const stop: number = second === end ? endStop : second;
    // second === end was already checked at evalAt === endStop in the checkSteps loop above.
    if (activeParts.length > 0 && second !== end) {
      for (const { number, shapeBuf, limits } of activeParts) {
        const { shape } = rigids[number]!;
        writeRootInto(
          shape,
          stop,
          now.subarray(STATE * number, STATE * (number + 1)),
          1,
          shapeBuf,
          turnBuf,
          rootBuf,
          false,
        );
        for (const { over } of limits)
          if (over(stop, rootBuf) > 0) return null;
      }
    }
    const momenta: Float64Array = readMomenta(rigids, now, stop);
    states.push({
      ...from,
      rigids: now,
      rigidsBefore: now,
      momenta,
      momentaBefore: momenta,
      step: 0,
      jumped: false,
      spots: [],
      loosed: new Set(),
    });
  }
  budget.left -= cost;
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
    left: 0,
    way: 0,
    missed: 0,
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
