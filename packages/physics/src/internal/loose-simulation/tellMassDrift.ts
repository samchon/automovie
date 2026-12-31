import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";

/**
 * The resultant of internal forces and impulses vanishes. Under uniform
 * gravity the common centre follows the same parabola through every
 * change of internal contact. On each interval the accepted centre is
 * cubic. Bound its four difference controls against the parabola using
 * position and velocity errors at both ends, before any track fitting.
 */
export function tellMassDrift(
  one: ILooseCase,
  frames: readonly ILooseFrame[],
): void {
  const { rigids, solids, masses, holds, joints, props, distance, report } = one;
  const origin = frames[0]?.states[0];
  if (!origin || rigids.length + masses.length < 2 || one.ties.length || one.clamps.length ||
      one.guides.length || props.strands?.length || props.laws.length || props.supports?.length ||
      props.contacts.some(({ moves }) => moves !== undefined) ||
      solids.some(({ rigid }) => rigid < 0) ||
      joints.some(({ parent, off }) => parent < 0 && off === null) ||
      rigids.some(({ mass, shape, outside }) => mass <= 0 || !shape.firm || outside !== null)) return;

  // An end made from other frames can have a prescribed member.
  // Only direct ends on this collection have a known reaction here.
  function external(end: ILooseCase["holds"][number]["a"]): boolean {
    return end.rigid < 0 && !end.points.length;
  }
  for (const hold of holds)
    if (external(hold.a) || external(hold.b) || hold.over?.some(external)) return;
  if (!holds.length && !joints.length &&
      !frames.some(({ steps }) => steps.some(({ hits, laps, touches }) =>
        hits.length || laps.length || touches.length))) return;

  let previous: ILooseFrame["span"] | undefined;
  for (const { span, growth, one: active } of frames) {
    if (growth || (masses.length && active.masses !== masses)) return;
    if (span === previous) continue;
    if (span.meets.some(({ rule }) => rule.still !== null) || span.meshes?.pins.length) return;
    previous = span;
  }
  const { x, y, z } = props.gravity;
  let total: number = rigids.reduce((sum, { mass }) => lowerSum(sum, mass), 0);
  for (const mass of masses) {
    if (mass <= 0) return;
    total = lowerSum(total, mass);
  }
  const initial = origin.rigids;
  const places = origin.places, speeds = origin.speeds;
  let worst: number = distance;
  let at: number = origin.second;
  for (const { states } of frames)
    for (const [index, row] of states.entries()) {
      const { second, rigids: current } = row;
      const low: number = lowerSum(second, -origin.second);
      const high: number = upperSum(second, -origin.second);
      // A repeated time has separate incoming and outgoing velocities.
      const third: number = upperDiv(Math.max(
        index > 0 ? upperSum(second, -states[index - 1].second) : 0,
        index + 1 < states.length ? upperSum(states[index + 1].second, -second) : 0,
      ), 3);
      function elapsed(u: number): number {
        return upperFrameProduct(u < 0 ? low : high, u);
      }
      function component(axis: number, gravity: number): number {
        const down = elapsed(gravity), up = elapsed(-gravity);
        const fall = elapsed(upperFrameProduct(0.5, down));
        const rise = elapsed(upperFrameProduct(0.5, up));
        let plus = 0, minus = 0, faster = 0, slower = 0;
        function add(mass: number, start: number, end: number, speed: number, rate: number): void {
          const forward = upperSum(upperSum(end, -start), upperSum(elapsed(-speed), rise));
          const backward = upperSum(upperSum(start, -end), upperSum(elapsed(speed), fall));
          plus = upperSum(plus, upperFrameProduct(mass, forward));
          minus = upperSum(minus, upperFrameProduct(mass, backward));
          faster = upperSum(faster, upperFrameProduct(mass, upperSum(upperSum(rate, -speed), up)));
          slower = upperSum(slower, upperFrameProduct(mass, upperSum(upperSum(speed, -rate), down)));
        }
        for (let i: number = 0; i < rigids.length; ++i) {
          const k: number = STATE * i + axis;
          add(rigids[i].mass, initial[k], current[k], initial[k + 7], current[k + 7]);
        }
        for (let i: number = 0; i < masses.length; ++i) {
          const k: number = 3 * i + axis;
          add(masses[i], places[k], row.places[k], speeds[k], row.speeds[k]);
        }
        // Both adjacent controls lie within |d| + h |d'| / 3.
        const miss = upperSum(Math.max(plus, minus), upperFrameProduct(third, Math.max(faster, slower)));
        return miss / total < Number.MAX_VALUE ? upperDiv(miss, total) : Infinity;
      }
      const drift = upperHypot3(component(0, x), component(1, y), component(2, z));
      if (drift <= worst) continue;
      worst = drift < Infinity ? drift : Infinity;
      at = second;
    }
  if (worst > distance)
    report.tell(
      "undecided", worst < Infinity ? [at, worst] : [at],
      `the centre of mass within ${distance} metres of free fall`,
      `The centre of mass could not be bounded within that distance on the motion adjoining second ${at}.`,
      "Check the initial momenta, internal reactions and velocities on both sides of impacts.",
    );
}

