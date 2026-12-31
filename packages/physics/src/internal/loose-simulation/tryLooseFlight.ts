import type { IFlightWay } from "../free-flight/IFlightWay";
import { STATE } from "../free-flight/STATE";
import { cutWay } from "../free-flight/cutWay";
import { stepFreely } from "../free-flight/stepFreely";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFlight } from "./ILooseFlight";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { WAY_SHARE } from "./WAY_SHARE";
import { boundLooseFlight } from "./boundLooseFlight";
import { findFlownPassings } from "./findFlownPassings";
import { keyInside } from "./keyInside";
import { tellCentre } from "./tellCentre";
import { tellOpenLimit } from "./tellOpenLimit";

/**
 * Fly each free rigid from its state after the grouped pushes of the span.
 *
 * @param seconds Collect the cuts for fitting the rigid roots, independently of mesh steps.
 * @returns A trial whose findings belong to the accepted frame, or `null` when a tie or possible contact needs stepping.
 */
export function tryLooseFlight(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
  seconds: Set<number>,
  drift?: ILooseFlight["drift"],
): ILooseFlight | null {
  const { rigids, props: { gravity }, distance, angle, time, report: parent, work } = one;
  const report = parent.open();
  const ways: IFlightWay[][] = [];
  const release = work?.reserve(STATE * Float64Array.BYTES_PER_ELEMENT);
  try {
    // stepFreely copies the initial coordinates into its arc. Reuse one state for
    // every rigid and every subdivision. The span already owns the grouped jumps.
    const state = new Float64Array(STATE);
    for (const [number, { mass, shape }] of rigids.entries()) {
      const given = { body: shape, mass, gravity, outside: span.outside[number] ?? null, report };
      const flown: IFlightWay[] = [];
      state.set(from.rigids.subarray(STATE * number, STATE * (number + 1)));
      let now: number = start;
      do {
        work?.debit("operations");
        const way = stepFreely(given, state, now, end);
        flown.push(way);
        for (const second of cutWay(shape, way, WAY_SHARE * distance, WAY_SHARE * angle))
          if (second > start && second < end) seconds.add(second);
        now = way.end;
        if (now < end) way.read(now, state);
      } while (now < end);
      ways.push(flown);
    }
  } finally {
    release?.();
  }
  for (const [number, rigid] of rigids.entries()) {
    const limits = span.outside[number]?.limits.filter(({ type, statement }) =>
      type === "parts" ? !from.gone.includes(statement) : !report.knows(keyInside(rigid, statement)),
    );
    if (!limits?.length) continue;
    const found = findFlownPassings(rigid.shape, ways[number]!, limits, start, end, time, seconds);
    for (const [index, { second, open }] of found.entries()) {
      const { type, statement } = limits[index]!;
      if (second !== null) {
        if (type === "parts") return null;
        tellCentre(report, rigid, statement, second);
      }
      if (open !== null) tellOpenLimit(report, { type, statement, second: open });
    }
  }
  const next = boundLooseFlight(one, span, { ways, report }, drift);
  return next && { ways, report, drift: next };
}
