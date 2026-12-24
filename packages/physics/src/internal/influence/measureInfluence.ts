import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsInfluenceMeasuring } from "../../services/AutoMoviePhysicsInfluenceMeasuring";
import { FRAME } from "./FRAME";
import type { IForceFit } from "./IForceFit";
import { findCrossing } from "./findCrossing";
import { fitForces } from "./fitForces";
import { listFrameSeconds } from "./listFrameSeconds";
import { prepareInfluences } from "./prepareInfluences";
import { readBodyFrames } from "./readBodyFrames";
import { readMoveFrame } from "./readMoveFrame";
import { readSize } from "./readSize";
import { readSolidSphere } from "./readSolidSphere";
import { refuseInfluence } from "./refuseInfluence";
import { turnVector } from "./turnVector";
import { writeForceCurves } from "./writeForceCurves";

const PRODUCER: string = "AutoMoviePhysicsInfluenceMeasuring.measure";

/** The acceleration by which a share of the weight is counted, metres per second squared. */
const WEIGHT: number = 9.80665;

/** Measure what acts on bodies along movements that are known. */
export function measureInfluence(
  props: AutoMoviePhysicsInfluenceMeasuring.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsInfluenceMeasuring.IMeasured> {
  const { bodies, roots, laws, interval, tolerance } = props;
  const { start, end } = interval;
  if (roots.length !== bodies.length)
    return refuseInfluence(PRODUCER, "range", [roots.length, bodies.length], "one movement for each body", "The movements of the roots do not belong to the bodies one to one.", "Give each body the movement of its root.");
  if (end < start)
    return refuseInfluence(PRODUCER, "range", [start, end], "an end at or after the begin", "The interval ends before it begins.", "Exchange its two seconds.");
  const prepared = prepareInfluences(PRODUCER, props);
  if (!prepared.success) return prepared;
  const { influences, pushes } = prepared.value;

  const root: Float64Array = new Float64Array(FRAME);
  const frames: readonly Float64Array[] = bodies.map(({ links }) => new Float64Array(FRAME * links.length));
  function place(second: number, reads: readonly number[]): readonly Float64Array[] {
    for (const body of reads) {
      readMoveFrame(roots[body], second, root, 0);
      readBodyFrames(bodies[body], second, root, frames[body]);
    }
    return frames;
  }

  const applied: AutoMoviePhysicsInfluenceMeasuring.IApplied[] = [];
  const entered: AutoMoviePhysicsInfluenceMeasuring.IEntered[] = [];
  const assumed: AutoMoviePhysicsInfluenceMeasuring.IAssumed[] = [];
  const partings: Map<number, number> = new Map();
  for (const { body, source, reads, law } of influences) {
    const { body: number, links } = bodies[body];
    let mass: number = 0;
    let reach: number = 0;
    for (const { mass: own, centre: { x, y, z }, solids } of links) {
      if (own === null)
        return refuseInfluence(PRODUCER, "missing", [law.statement, number], "the mass of every link", `Body ${number} has a link without a mass, so the error that its forces may have is unknown.`, "Give the link a mass or its material a density.");
      mass += own;
      reach = Math.max(reach, Math.sqrt(x * x + y * y + z * z));
      for (const sphere of solids.map(readSolidSphere))
        if (sphere) reach = Math.max(reach, sphere[3] + Math.sqrt(sphere[0] ** 2 + sphere[1] ** 2 + sphere[2] ** 2));
    }
    const limit: number = tolerance * mass * WEIGHT;
    // A body without any extent states no length. Then a metre turns a force into a moment.
    const limits: readonly number[] = law.links.flatMap(() => [limit, limit * (reach > 0 ? reach : 1)]);

    let fault: number = -1;
    const wrench: Float64Array = new Float64Array(6 * links.length);
    const read = (second: number, out: Float64Array): void => {
      const placed: readonly Float64Array[] = place(second, reads);
      if (law.fault && fault < 0) fault = law.fault(second, placed);
      if (fault >= 0) return;
      wrench.fill(0);
      law.act(second, placed, wrench);
      for (const [index, link] of law.links.entries()) out.set(wrench.subarray(6 * link, 6 * link + 6), 6 * index);
    };
    const signs: readonly ((second: number) => number)[] = law.signs.map((sign) => (second: number): number => sign(second, place(second, reads)));
    const first: number = Math.max(start, law.during.start);
    const known: number | undefined = partings.get(source);
    // An interval without a length still has its forces, held for a second.
    const until: number = end > start ? end : start + 1;
    const last: number = known ?? Math.min(until, law.during.end);
    const moved: readonly number[] = reads.flatMap((one) => [roots[one], ...bodies[one].links.map(({ moves }) => moves)].flatMap(listFrameSeconds));
    const knots = (stop: number): readonly number[] => [
      first, ...[...new Set([...law.seconds, ...moved])].filter((second) => second > first && second < stop).sort((a, b) => a - b), stop,
    ];
    const nothing: IForceFit = { times: [first, last > first ? last : until], coefficients: [new Float64Array(24 * law.links.length)] };
    const refuse = ({ kind, second, error }: IForceFit.IFault): ReturnType<typeof refuseInfluence> => refuseInfluence(
      PRODUCER, kind, [second, error], "an error of 1 as a multiple of the allowed one",
      `The force of statement ${law.statement} on body ${number} is no curve within its tolerance near second ${second}.`, "Allow a greater error, or smooth what jumps there.",
    );
    let fit: IForceFit | IForceFit.IFault = last > first ? fitForces(read, 6 * law.links.length, knots(last), signs, limits) : nothing;
    if ("kind" in fit) return refuse(fit);

    // Every piece shows five places in time, close enough to have a cubic between them.
    const { times } = fit;
    const marks: readonly number[] = times.slice(1).flatMap((to, piece) =>
      [0, 1, 2, 3].map((quarter) => times[piece] + ((to - times[piece]) * quarter) / 4).concat(Math3.adjacentFloat64(to, false)));
    const find = (holds: (second: number) => boolean): number | null => {
      let before: number | null = null;
      for (const second of marks) {
        if (!holds(second)) before = second;
        else if (before !== null) return findCrossing(holds, before, second);
      }
      return null;
    };
    const { parts, entry } = law;
    if (parts && known === undefined && last > first) {
      const pulls = (second: number): boolean => parts.pull(second, place(second, reads)) > parts.most;
      const second: number | null = pulls(first) ? first : find(pulls);
      if (second !== null) {
        partings.set(source, second);
        fit = second > first ? fitForces(read, 6 * law.links.length, knots(second), signs, limits) : nothing;
        if ("kind" in fit) return refuse(fit);
      }
    }
    if (entry) {
      const second: number | null = find((one) => entry(one, place(one, reads)) <= 0);
      if (second !== null) entered.push({ second, statement: law.statement, body: number });
    }
    if (fault >= 0)
      return refuseInfluence(PRODUCER, "range", [law.statement, number, fault], "a centre outside the link", `The centre of the field of statement ${law.statement} comes inside link ${fault} of body ${number}, where the law of a point does not hold.`, "Keep the body away from the centre, or give the field an even part alone.");

    const curves: readonly IAutoMovieStagedCurve[] = writeForceCurves(fit, 2 * law.links.length, { start, end: until });
    for (const [index, link] of law.links.entries()) {
      applied.push({ statement: law.statement, body: number, link, force: curves[2 * index], moment: curves[2 * index + 1] });
      const doubt: number = law.doubts[index];
      if (doubt > 0) assumed.push({ statement: law.statement, body: number, link, error: doubt });
    }
  }

  return {
    success: true,
    value: {
      applied, assumed,
      entered: entered.sort((a, b) => a.second - b.second),
      parted: [...partings].map(([source, second]) => ({ second, statement: laws[source].statement })).sort((a, b) => a.second - b.second),
      pushes: pushes.map(({ body, link, reads, law, place: readPlace, axes }): AutoMoviePhysicsInfluenceMeasuring.IPushed => {
        const { during: { start: second }, size, impulse, moment, statement } = law;
        const placed: readonly Float64Array[] = place(second, reads);
        const [at, frame]: [Float64Array, Float64Array] = [new Float64Array(FRAME), new Float64Array(FRAME)];
        readPlace(second, placed, at);
        axes(second, placed, frame);
        const share: number = readSize(size, second);
        const [x, y, z] = turnVector(frame, impulse, share);
        const [mx, my, mz] = turnVector(frame, moment ?? { x: 0, y: 0, z: 0 }, share);
        return {
          second, statement,
          push: {
            on: { body, link, answers: true }, point: { x: at[0], y: at[1], z: at[2] },
            impulse: { x, y, z }, moment: moment ? { x: mx, y: my, z: mz } : null,
          },
        };
      }).sort((a, b) => a.second - b.second),
    },
  };
}
