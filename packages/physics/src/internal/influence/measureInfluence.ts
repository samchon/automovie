import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluenceMeasuring } from "../../services/AutoMoviePhysicsInfluenceMeasuring";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { FRAME } from "./FRAME";
import type { IForceFit } from "./IForceFit";
import { assumeMass } from "./assumeMass";
import { findRise } from "./findRise";
import { fitForces } from "./fitForces";
import { listFrameSeconds } from "./listFrameSeconds";
import { listShades } from "./listShades";
import { orderInterval } from "./orderInterval";
import { prepareFrameReader } from "./prepareFrameReader";
import { prepareInfluences } from "./prepareInfluences";
import { readBodyFrames } from "./readBodyFrames";
import { readMoveFrame } from "./readMoveFrame";
import { readSize } from "./readSize";
import { readSolidSphere } from "./readSolidSphere";
import { turnVector } from "./turnVector";
import { writeForceCurves } from "./writeForceCurves";

/** Measure what acts on bodies along movements that are known. */
export function measureInfluence(
  props: AutoMoviePhysicsInfluenceMeasuring.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsInfluenceMeasuring.IMeasured, AutoMoviePhysicsInfluenceMeasuring.IMeasured> {
  const { roots, laws, gravity, tolerance } = props;
  const told: IFinding[] = [];
  const interval: IAutoMovieMotionInterval = orderInterval(
    PRODUCER,
    props.interval,
    told,
  );
  const { start, end } = interval;
  if (roots.length !== props.bodies.length)
    told.push(createFinding(PRODUCER, "range", [roots.length, props.bodies.length], "one movement for each body", `${roots.length} movements are given for ${props.bodies.length} bodies. What has no partner is left out.`, "Give each body the movement of its root."));
  const bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[] = props.bodies.slice(
    0,
    roots.length,
  );
  // Each curve has a knot where a face enters, so a jump there is exact.
  const { influences, pushes, weigh, fill } = prepareInfluences(
    PRODUCER,
    { bodies, laws, gravity, interval },
    told,
    0,
  );

  const root: Float64Array = new Float64Array(FRAME);
  const frames: readonly Float64Array[] = bodies.map(
    ({ links }) => new Float64Array(FRAME * links.length),
  );
  function place(
    second: number,
    reads: readonly number[],
  ): readonly Float64Array[] {
    for (const body of reads) {
      readMoveFrame(roots[body], second, root, 0);
      readBodyFrames(bodies[body], second, root, frames[body]);
    }
    return frames;
  }
  /** The mass by which the error of the forces on a body counts. */
  const counted: Map<number, number> = new Map();
  function massOf(body: number): number {
    const known: number | undefined = counted.get(body);
    if (known !== undefined) return known;
    let mass: number = weigh(body).reduce((sum, own) => sum + own, 0);
    if (!(mass > 0)) {
      mass = assumeMass(bodies[body].links.flatMap(({ solids }) => solids));
      told.push(
        createFinding(
          PRODUCER,
          "missing",
          [bodies[body].body, mass],
          "a mass above 0 kilograms",
          `Body ${bodies[body].body} has no mass, and the error that its forces may have is a share of its weight. ${mass} kilograms are assumed for it.`,
          "Give one of its links a mass.",
        ),
      );
    }
    counted.set(body, mass);
    return mass;
  }

  const applied: AutoMoviePhysicsInfluenceMeasuring.IApplied[] = [];
  const entered: AutoMoviePhysicsInfluenceMeasuring.IEntered[] = [];
  const assumed: AutoMoviePhysicsInfluenceMeasuring.IAssumed[] = [];
  const borne: AutoMoviePhysicsInfluenceMeasuring.IBorne[] = [];
  /** The bodies in each fluid, and the seconds at which it was read. */
  const surrounded: Map<number, { readonly bodies: number[]; readonly seconds: Set<number> }> = new Map();
  const partings: Map<number, number> = new Map();
  for (const { body, source, reads, present, law } of influences) {
    const { body: number, links } = bodies[body];
    const { inside, parts, entry } = law;
    const limit: number = tolerance * massOf(body) * WEIGHT;
    const lever: number = readLever(bodies[body], laws[source]);
    const own: AutoMoviePhysicsInfluencePreparing.ILaw = laws[source];
    // A body without any extent is turned by a stated moment alone, whose own size counts then.
    const turn: number = lever > 0
      ? limit * lever
      : own.type === "force" && own.moment
        ? tolerance * Math.sqrt(own.moment.x ** 2 + own.moment.y ** 2 + own.moment.z ** 2)
        : Infinity;
    const limits: readonly number[] = law.links.flatMap(() => [limit, turn]);

    /** The first reading at which the centre of a field was within a link without a volume. */
    const within: (readonly [link: number, second: number])[] = [];
    const wrench: Float64Array = new Float64Array(6 * links.length);
    const read = (second: number, out: Float64Array): void => {
      if (
        present &&
        !present.some(({ start: from, end: to }) => second >= from && second < to)
      )
        return;
      const placed: readonly Float64Array[] = place(second, reads);
      if (inside && within.length === 0) {
        const [link, depth] = inside(second, placed);
        if (depth > 0) within.push([link, second]);
      }
      wrench.fill(0);
      law.act(second, placed, wrench);
      for (const [index, link] of law.links.entries())
        out.set(wrench.subarray(6 * link, 6 * link + 6), 6 * index);
    };
    const signs: readonly ((second: number) => number)[] = law.signs.map(
      (sign) => (second: number): number => sign(second, place(second, reads)),
    );
    const first: number = Math.max(start, law.during.start);
    const known: number | undefined = partings.get(source);
    // An interval without a length still has its forces, held for a second.
    const until: number = end > start ? end : start + 1;
    const last: number = known ?? Math.min(until, law.during.end);
    const moved: readonly number[] = reads.flatMap((one) =>
      [roots[one], ...bodies[one].links.map(({ moves }) => moves)].flatMap(
        listFrameSeconds,
      ),
    );
    const edges: readonly number[] = (present ?? []).flatMap((time) => [
      time.start,
      time.end,
    ]);
    const knots = (stop: number): readonly number[] => [
      first,
      ...[...new Set([...law.seconds, ...moved, ...edges])].filter((second) => second > first && second < stop).sort((
        a,
        b,
      ) => a - b),
      stop,
    ];
    const nothing: IForceFit = {
      times: [first, last > first ? last : until],
      coefficients: [new Float64Array(24 * law.links.length)],
      miss: null,
    };
    let fit: IForceFit = last > first
      ? fitForces(read, 6 * law.links.length, knots(last), signs, limits)
      : nothing;

    // Every piece shows five places in time, close enough to have a cubic between them.
    const { times } = fit;
    const marks: readonly number[] = times.slice(1).flatMap((to, piece) =>
      [0, 1, 2, 3].map((quarter) => times[piece] + ((to - times[piece]) * quarter) / 4).concat(
        Math3.adjacentFloat64(to, false),
      ),
    );
    if (own.type === "fluid") {
      const volume: number = fill(body, source);
      borne.push({
        statement: own.statement,
        body: number,
        volume,
        density: volume > 0 ? massOf(body) / volume : null,
      });
      const kept = surrounded.get(source) ??
        { bodies: [], seconds: new Set<number>() };
      kept.bodies.push(body);
      for (const second of times) kept.seconds.add(second);
      surrounded.set(source, kept);
    }
    if (parts && known === undefined && last > first) {
      const over = (second: number): number => parts.pull(second, place(second, reads)) -
        parts.most;
      const second: number | null = over(first) > 0
        ? first
        : findRise(over, marks);
      if (second !== null) {
        partings.set(source, second);
        fit =
          second > first ? fitForces(read, 6 * law.links.length, knots(second), signs, limits) : nothing;
      }
    }
    if (entry) {
      const second: number | null = findRise(
        (one) => -entry(one, place(one, reads)),
        marks,
      );
      if (second !== null)
        entered.push({ second, statement: law.statement, body: number });
    }
    for (const [link, second] of within)
      told.push(createFinding(PRODUCER, "missing", [law.statement, number, link, second], "solids that bound a volume", `The centre of the field of statement ${law.statement} is within link ${link} of body ${number} at second ${second}, and no solid of that link bounds a volume, so nothing tells how its mass is spread. It is assumed to lie at the centre of mass.`, "Close a mesh of the link, or give it a solid with a volume."));
    if (fit.miss)
      told.push(createFinding(PRODUCER, "missed", [law.statement, number, fit.miss.second, fit.miss.error], "an error of 1 as a multiple of the allowed one", `The force of statement ${law.statement} on body ${number} is missed by ${fit.miss.error} times the allowed error near second ${fit.miss.second}. The nearest curve is given.`, "Allow a greater error, or smooth what jumps there."));

    const curves: readonly IAutoMovieStagedCurve[] = writeForceCurves(
      fit,
      2 * law.links.length,
      { start, end: until },
    );
    for (const [index, link] of law.links.entries()) {
      applied.push({
        statement: law.statement,
        body: number,
        link,
        force: curves[2 * index],
        moment: curves[2 * index + 1],
      });
      const doubt: number = law.doubts[index];
      if (doubt > 0)
        assumed.push({ statement: law.statement, body: number, link, error: doubt });
    }
  }

  for (const [source, { bodies: among, seconds }] of surrounded) {
    const law: AutoMoviePhysicsInfluencePreparing.ILaw = laws[source];
    if (law.type !== "fluid" || among.length < 2) continue;
    const { statement, flow, gusts, surface } = law;
    if (
      gusts &&
      gusts.intensity > 0 &&
      (flow.x !== 0 ||
      flow.y !== 0 ||
      flow.z !== 0)
    )
      told.push(createFinding(PRODUCER, "missing", [statement, gusts.intensity], "how gusts differ across the stream", `The stream of statement ${statement} swells by ${gusts.intensity} of its mean, and nobody states how far that reaches across it. Every body beside another one is assumed to feel the same gust at once.`, "Give each body a stream with a seed of its own where they stand far apart."));
    const reader = prepareFrameReader(surface, bodies);
    if (typeof reader === "number") continue;
    for (
      const { second, front, back } of
      listShades(law, bodies, among, [...seconds].sort((
      a,
      b,
    ) => a - b), reader, place)
    )
      told.push(createFinding(PRODUCER, "missing", [statement, bodies[front].body, bodies[back].body, second], "the stream behind a body", `Body ${bodies[back].body} lies within its own width behind body ${bodies[front].body} in the stream of statement ${statement} at second ${second}. How much of the stream is left there is not known. All of it is assumed.`, "Give the body behind a stream of its own that is as weak as it should be."));
  }

  return answerWith({
    applied, assumed, borne,
    entered: entered.sort((a, b) => a.second - b.second),
    parted: [...partings].map(([source, second]) => ({ second, statement: laws[source].statement })).sort((
      a,
      b,
    ) => a.second - b.second),
    pushes: pushes.flatMap((
      { body, load, reads, law, place: readPlace, axes },
    ): readonly AutoMoviePhysicsInfluenceMeasuring.IPushed[] => {
      const { during: { start: second }, size, impulse, moment, statement } = law;
      const placed: readonly Float64Array[] = place(second, reads);
      const [at, frame]: [Float64Array, Float64Array] = [new Float64Array(FRAME), new Float64Array(FRAME)];
      readPlace(second, placed, at);
      axes(second, placed, frame);
      const share: number = readSize(size, second);
      const [x, y, z] = turnVector(frame, impulse, share);
      const [mx, my, mz] = turnVector(frame, moment ?? { x: 0, y: 0, z: 0 }, share);
      if (law.at.type === "link")
        return [{
          second, statement,
          push: {
            on: { body, link: law.at.link, answers: true }, point: { x: at[0], y: at[1], z: at[2] },
            impulse: { x, y, z }, moment: moment ? { x: mx, y: my, z: mz } : null,
          },
        }];
      // What several links share is told at the origin of each of them.
      const wrench: Float64Array = new Float64Array(6 * bodies[body].links.length);
      load.add(second, placed, at, [x, y, z], [mx, my, mz], wrench);
      return load.links.map((link) => {
        const [origin, own]: readonly Float64Array[] = [placed[body].subarray(FRAME * link, FRAME * link + 3), wrench.subarray(6 * link, 6 * link + 6)];
        return {
          second, statement,
          push: {
            on: { body, link, answers: true }, point: { x: origin[0], y: origin[1], z: origin[2] },
            impulse: { x: own[0], y: own[1], z: own[2] }, moment: { x: own[3], y: own[4], z: own[5] },
          },
        };
      });
    }).sort((a, b) => a.second - b.second),
  }, told);
}

const PRODUCER: string = "AutoMoviePhysicsInfluenceMeasuring.measure";

/** The acceleration by which a share of the weight is counted, metres per second squared. */
const WEIGHT: number = 9.80665;

/**
 * Read how far from the origin of a link something acts at most: at its solids, at its centre
 * of mass, or where the law itself takes hold.
 */
function readLever(
  { body, links }: AutoMoviePhysicsInfluencePreparing.IBody,
  law: AutoMoviePhysicsInfluencePreparing.ILaw,
): number {
  const grips: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = law.type === "tie"
    ? [law.a, ...law.over, law.b]
    : law.type === "force"
      ? [law.at]
      : [];
  function reachOf(
    frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  ): readonly number[] {
    if (frame.type !== "link" && frame.type !== "made") return [];
    const { x, y, z } = frame.at.position;
    const own: number = Math.sqrt(x * x + y * y + z * z);
    if (frame.type === "link") return frame.body === body ? [own] : [];
    return frame.members.flatMap((member) =>
      reachOf(member.frame).map((reach) => reach + own),
    );
  }
  return Math.max(0,
    ...links.flatMap(({ centre, solids }) => [
      Math.sqrt(centre.x ** 2 + centre.y ** 2 + centre.z ** 2),
      ...solids.map(readSolidSphere).flatMap((sphere) => (sphere ? [sphere[3] + Math.sqrt(sphere[0] ** 2 + sphere[1] ** 2 + sphere[2] ** 2)] : [])),
    ]),
    ...grips.flatMap(reachOf));
}
