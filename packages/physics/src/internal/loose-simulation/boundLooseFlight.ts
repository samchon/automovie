import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IDrift } from "../free-flight/IDrift";
import type { IFlightWay } from "../free-flight/IFlightWay";
import { carryDrift } from "../free-flight/carryDrift";
import { holdsLimits } from "../free-flight/holdsLimits";
import { keepsForces } from "../free-flight/keepsForces";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFlight } from "./ILooseFlight";
import type { ILooseSpan } from "./ILooseSpan";

/** Cutting and fitting together take less than a sixth of each root tolerance (WAY_SHARE and storeRigids). */
const SHARE: number = 5 / 6;

const ZERO: IDrift = { place: 0, turn: 0, speed: 0, turning: 0, energy: 0 };

/**
 * Compare uninterrupted free flight with the forces from its numerical starting state.
 *
 * @param drift Incoming errors by rigid. A rejected trial changes neither those errors nor the parent report.
 * @returns Errors at the end and a bound for each moving surface throughout the frame.
 *   A missing bound on a potential contact sends the trial back to the coupled solve.
 */
export function boundLooseFlight(
  { rigids, solids, props: { gravity }, distance, angle, work }: ILooseCase,
  span: ILooseSpan,
  flight: Pick<ILooseFlight, "ways" | "report">,
  drift?: ILooseFlight["drift"],
): ILooseFlight["drift"] | null {
  const { report } = flight;
  const next = new Map<number, { readonly gap: IDrift; readonly last: IFlightWay; readonly surface: number }>();
  for (const [number, ways] of flight.ways.entries()) {
    const { body, link, shape, mass, reach } = rigids[number]!;
    const outside = span.outside[number] ?? null;
    const before = drift?.get(number);
    if (!outside && !before) continue;
    const key: string = `flight-drift/${body}/${link}`;
    if (!before && ways.every((way) => {
      work?.debit("operations");
      return keepsForces({ body: shape, outside }, way);
    })) continue;

    const start: number = ways[0]!.start;
    const last: IFlightWay = ways[ways.length - 1]!;
    const pushes = before && start === span.start
      ? span.pushes.filter(({ rigid }) => rigid === number)
      : [];
    // A previous arc ending at start contributes only its left state to carryDrift.
    // Only the grouped impulses apply, even when a neighbouring timestamp falls inside an arc.
    const pushed = before && pushes.length > 0;
    const source = outside && outside.pushes.length > 0
      ? { ...outside, pushes: pushes.map(({ push }) => push) }
      : outside;
    const ties = outside?.limits.filter(({ type }) => type === "parts");
    let held: boolean = true;
    if (ties?.length && outside?.changes && outside.varies) {
      // holdsLimits compares states at the root. A displaced centre needs a different pace and lever.
      const own = new Float64Array(15);
      shape.read(start, own);
      held = own[0] === 0 && own[1] === 0 && own[2] === 0;
    }
    let surface: number = 0;
    const away = (place: number, turn: number): number => upperSum(place, upperProduct(reach, turn));
    work?.debit("operations");
    const after = (before && !shape.stands(before.last.start, last.end)) ||
      (pushed && (!outside || pushes.some(({ push }) => push.second !== start)))
      ? null
      : carryDrift(
          { body: shape, mass, gravity, outside: source, distance, angle },
          before && pushed ? [before.last, ...ways] : ways,
          start,
          before?.gap ?? ZERO,
          (part) => {
            work?.debit("operations");
            if (ties?.length) held &&= holdsLimits(ties, part);
            // The root enclosure includes centre drift. A surface can also
            // move through the angle error at its lever from that centre.
            if (span.meets.length)
              surface = Math.max(surface, away(part.apart.place, part.apart.turn));
          },
        );
    if (held && after && after.most < Infinity) {
      // Under weight alone both speed errors persist and the end encloses
      // the whole parabola. carryDrift has no intermediate forces to visit.
      if (!outside && span.meets.length) surface = away(after.gap.place, after.gap.turn);
      next.set(number, { gap: after.gap, last, surface });
      if (after.most <= SHARE) continue;
    } else if (span.meets.some(({ a, b }) => solids[a]!.rigid === number || solids[b]!.rigid === number))
      return null;
    if (!report.once(key)) continue;
    const multiple = held && after && after.most < Infinity ? after.most : null;
    report.tell(
      "undecided",
      multiple !== null ? [body, link, start, last.end, multiple] : [body, link, start, last.end],
      `free flight within ${SHARE} of the distance and angle tolerances before fitting`,
      `For link ${link} of body ${body} in free flight from second ${start} to ${last.end}, ` +
        (!held ? "the pull on a tie may cross its limit within the movement error."
          : multiple !== null ? `the accumulated error bound reaches ${multiple} times the requested tolerance.`
          : "the accumulated error of the movement under its forces could not be bounded."),
      "Check the force variation and any tie limits over this interval, or shorten the flight.",
      [],
      "warning",
    );
  }
  return next;
}
