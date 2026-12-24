import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";
import { FRAME } from "./FRAME";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFrameReader } from "./IFrameReader";
import type { IPreparedInfluence } from "./IPreparedInfluence";
import type { IPreparedPush } from "./IPreparedPush";
import { assumeMass } from "./assumeMass";
import { carriersOf } from "./carriersOf";
import { prepareFieldLaw } from "./prepareFieldLaw";
import { prepareFlowSolid } from "./prepareFlowSolid";
import { prepareFluidLaw } from "./prepareFluidLaw";
import { prepareForceLaw } from "./prepareForceLaw";
import { prepareFrameLoad } from "./prepareFrameLoad";
import { prepareFrameReader } from "./prepareFrameReader";
import { prepareTieLaw } from "./prepareTieLaw";
import { reachLink } from "./reachLink";
import { readAcceleration } from "./readAcceleration";
import { shareFluids } from "./shareFluids";

/**
 * Prepare every influence on every body of a request.
 *
 * What cannot act on one of the bodies in the interval is left out in silence, because it is
 * no difference. A statement that cannot be read is left out and told.
 *
 * @param producer The operation that is asked.
 * @param told Takes what is assumed, left out or in conflict.
 * @param width Metres of depth over which a face that lies level comes into a fluid at least.
 * @returns The influences, the pushes, the mass of each link of a body as it counts, and the
 *   cubic metres of all solids of a body that a fluid reaches.
 */
export function prepareInfluences(
  producer: string,
  { bodies, laws, gravity, interval }: {
    readonly bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[];
    readonly laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[];
    readonly gravity: IAutoMovieVector3;
    readonly interval: IAutoMovieMotionInterval;
  },
  told: IFinding[],
  width: number,
): {
  readonly influences: readonly IPreparedInfluence[]; readonly pushes: readonly IPreparedPush[];
  readonly weigh: (body: number) => readonly number[]; readonly fill: (
    body: number,
    source: number,
  ) => number;
} {
  type Law = AutoMoviePhysicsInfluencePreparing.ILaw;
  type Fluid = AutoMoviePhysicsInfluencePreparing.ILaw.IFluid;
  const influences: IPreparedInfluence[] = [];
  const pushes: IPreparedPush[] = [];
  const list = (
    body: number,
    frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[],
  ): readonly number[] =>
    [...new Set([body, ...frames.flatMap((frame) => carriersOf(frame, bodies))])].filter(
      (one) => one >= 0,
    );

  /** Read frames, or tell once that the statement is left out. */
  const strangers: Set<number> = new Set();
  const readFrames = (
    { statement }: Law,
    frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[],
  ): readonly IFrameReader[] | null => {
    const readers: IFrameReader[] = [];
    for (const frame of frames) {
      const reader: IFrameReader | number = prepareFrameReader(frame, bodies);
      if (typeof reader !== "number") {
        readers.push(reader);
        continue;
      }
      if (!strangers.has(statement)) told.push(createFinding(
        producer, "reference", [statement, reader], "the movement of every body that carries a frame of the statement",
        `Statement ${statement} has a frame on body ${reader}, whose movement is not given here. The statement is left out.`,
        "Give the frame by its movement, or ask for both bodies together.",
      ));
      strangers.add(statement);
      return null;
    }
    return readers;
  };

  const masses: (readonly number[] | undefined)[] = [];
  const weigh = (body: number): readonly number[] => (masses[body] ??= bodies[body].links.map((
    { mass, solids: own },
    link,
  ) => {
    if (mass !== null) return mass;
    const assumed: number = assumeMass(own);
    told.push(createFinding(
      producer, "missing", [bodies[body].body, link, assumed], "the mass of every link",
      `Link ${link} of body ${bodies[body].body} states no mass. ${assumed} kilograms are assumed.`, "Give the link a mass or its material a density.",
    ));
    return assumed;
  }));

  const solids: (readonly (readonly [number: number, solid: IFlowSolid])[] | undefined)[] = [];
  /** The solids of a body that a fluid reaches. */
  const readSolids = (body: number, law: Fluid): readonly IFlowSolid[] =>
    (solids[body] ??= bodies[body].links.flatMap(({ solids: own }, link) => own.flatMap((
      solid,
      number,
    ) => {
      const read: IFlowSolid | null = prepareFlowSolid(solid, link);
      return read ? [[number, read] as const] : [];
    }))).flatMap(([number, solid]) => ((reachLink(law, bodies[body].body, solid.link) ?? [number]).includes(number) ? [solid] : []));
  /** Whether two fluids reach something of a body together. */
  const share = (body: number, a: Fluid, b: Fluid): boolean => {
    if (!a.only && !b.only) return true;
    const others: readonly IFlowSolid[] = readSolids(body, b);
    return readSolids(body, a).some((solid) => others.includes(solid));
  };

  /** The fluids around a body with the times in which each of them acts. */
  const around: (ReadonlyMap<Fluid, readonly IAutoMovieMotionInterval[]> | undefined)[] = [];
  const readFluids = (
    body: number,
  ): ReadonlyMap<Fluid, readonly IAutoMovieMotionInterval[]> => {
    const known = around[body];
    if (known) return known;
    const number: number = bodies[body].body;
    const fluids: readonly Fluid[] = laws.flatMap(
      (law) => (law.type === "fluid" && law.on.includes(number) && readFrames(law, [law.surface])
        ? [law]
        : []),
    );
    const shares = shareFluids(fluids, interval, (first, other) => share(body, first, other), (
      first,
      other,
      { start, end },
      meets,
    ) => {
      told.push(meets
        ? createFinding(producer, "conflict", [first.statement, other.statement, start, end], "one fluid at each place",
            `The fluids of statements ${first.statement} and ${other.statement} fill one place around body ${number} between seconds ${start} and ${end}. The first of them stays there.`,
            "Give them times that follow each other, or turn the surface of the upper one over.")
        : createFinding(producer, "undecided", [first.statement, other.statement, start, end], "one fluid at each place",
            `The fluids of statements ${first.statement} and ${other.statement} surround body ${number}, and a link carries the surface of one, so it is not known whether they fill one place. Both act.`,
            "Give them times that follow each other, or give both surfaces by their movements."));
    });
    return (around[body] =
      new Map(fluids.map((law, index) => [law, shares[index]])));
  };

  for (const [source, law] of laws.entries()) {
    const { statement, during } = law;
    if (law.type === "impulse") {
      if (during.start < interval.start || during.start > interval.end)
        continue;
    } else if (
      during.start >= during.end ||
      during.start >= interval.end && interval.end > interval.start ||
      during.end <= interval.start
    )
      continue;

    if (law.type === "force" || law.type === "impulse") {
      const { at } = law;
      if (at.type !== "link" && at.type !== "made") {
        told.push(
          createFinding(
            producer,
            "unsupported",
            statement,
            "a frame on a link",
            `Statement ${statement} pushes at a frame that no link carries. It is left out.`,
            "Put the frame on the link that is pushed.",
          ),
        );
        continue;
      }
      const carriers: readonly number[] = carriersOf(at, bodies);
      if (carriers.length === 0) continue;
      const readers: readonly IFrameReader[] | null = readFrames(law, [
        at,
        law.in,
      ]);
      if (!readers) continue;
      const [readPlace, readAxes] = readers;
      for (const body of carriers) {
        const reads: readonly number[] = list(body, [at, law.in]);
        const load: ReturnType<typeof prepareFrameLoad> = prepareFrameLoad(
          at,
          bodies,
          body,
        );
        if (law.type === "impulse")
          pushes.push({ body, load, reads, law, place: readPlace, axes: readAxes });
        else influences.push({ body, source, reads, present: null, law: prepareForceLaw(law, load, readPlace, readAxes) });
      }
      continue;
    }

    if (law.type === "tie") {
      const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [
        law.a,
        ...law.over,
        law.b,
      ];
      const own: readonly number[] = list(-1, frames);
      if (own.length === 0) continue;
      const readers: readonly IFrameReader[] | null = readFrames(law, frames);
      if (!readers) continue;
      const shortest: number = readLeast(law.length);
      if (!(shortest > 0)) {
        told.push(
          createFinding(
            producer,
            "range",
            [statement, shortest],
            "a length above 0 metres",
            `The tie of statement ${statement} has no length at some second, so its strain has no size. It is left out.`,
            "Give it a length, or join the two frames by a relation.",
          ),
        );
        continue;
      }
      for (const body of own)
        influences.push({ body, source, reads: own, present: null, law: prepareTieLaw(law, body, bodies, readers) });
      continue;
    }

    const frame: AutoMoviePhysicsInfluencePreparing.IFrame = law.type === "field"
      ? law.in
      : law.surface;
    for (const [body, given] of bodies.entries()) {
      if (!law.on.includes(given.body)) continue;
      const readers: readonly IFrameReader[] | null = readFrames(law, [frame]);
      if (!readers) break;
      const [read] = readers;
      if (law.type === "field") {
        influences.push({
          body,
          source,
          reads: list(body, [frame]),
          present: null,
          law: prepareFieldLaw(law, body, given, weigh(body), read),
        });
        continue;
      }
      const fluids: ReadonlyMap<Fluid, readonly IAutoMovieMotionInterval[]> = readFluids(
        body,
      );
      const present: readonly IAutoMovieMotionInterval[] = fluids.get(law)!;
      if (present.length === 0) continue;
      const own: readonly IFlowSolid[] = readSolids(body, law);
      if (law.only && own.length === 0) continue;
      if (
        law.bounded &&
        law.density > THIN &&
        own.some((
        { mesh, rounds, volume },
      ) => !mesh && rounds.length === 0 && volume === 0)
      )
        told.push(createFinding(producer, "missing", [statement, given.body, 0], "solids that bound a volume", `The fluid of statement ${statement} bears body ${given.body} by its volume, and one of its meshes is open. That mesh is assumed to displace 0 cubic metres.`, "Close the mesh, or give the link another solid for its volume."));
      const others: readonly [Fluid, readonly IAutoMovieMotionInterval[]][] = law.bounded
        ? []
        : [...fluids].filter(([one]) => one.bounded && share(body, one, law));
      // Its own surface bounds it whenever it acts, and that of another one while the other acts.
      const bounds: readonly { readonly read: IFrameReader; readonly during: IAutoMovieMotionInterval }[] = law.bounded
        ? [{ read, during: { start: -Infinity, end: Infinity } }]
        : others.flatMap(([one, times]) =>
            (readFrames(one, [one.surface]) ?? []).flatMap((reader) =>
              times.map((time) => ({ read: reader, during: time })),
            ),
          );
      const fields: readonly { readonly law: AutoMoviePhysicsInfluencePreparing.ILaw.IField; readonly read: IFrameReader }[] = laws.flatMap((
        one,
      ) =>
        (one.type === "field" && one.on.includes(given.body) ? (readFrames(one, [one.in]) ?? []).map((
          reader,
        ) => ({ law: one, read: reader })) : []));
      const carrier: Float64Array = new Float64Array(FRAME);
      influences.push({
        body,
        source,
        present,
        reads: list(body, [
          frame,
          ...others.map(([{ surface }]) => surface),
          ...fields.map(({ law: one }) => one.in),
        ]),
        law: prepareFluidLaw(
          law,
          body,
          given,
          own,
          read,
          bounds,
          (second, links, at) => {
            const sum: [number, number, number] = [
              gravity.x,
              gravity.y,
              gravity.z,
            ];
            for (const { law: field, read: readField } of fields) {
              if (second < field.during.start || second >= field.during.end)
                continue;
              readField(second, links, carrier);
              for (
                const [axis, value] of
                readAcceleration(field, second, carrier, at).entries()
              )
                sum[axis] += value;
            }
            return sum;
          },
          width,
        ),
      });
    }
  }
  return {
    influences,
    pushes,
    weigh,
    fill: (body, source) => {
      const law: Law = laws[source];
      return law.type === "fluid"
        ? readSolids(body, law).reduce((sum, { volume }) => sum + volume, 0)
        : 0;
    },
  };
}

/**
 * Greatest density, kg/m³, of a fluid that need not know the volume of an open surface. Air
 * bears a thing by less than a hundredth of its weight from 120 kg/m³ upward.
 */
const THIN: number = 10;

/** Read the least value of a curve of one number. */
function readLeast({ times, coefficients }: IAutoMovieStagedCurve): number {
  if (times.length === 0) return 0;
  return Math.min(...Array.from({ length: coefficients.length / 4 }, (
    _,
    piece,
  ) =>
    Cubic.cubicRange(coefficients, 4 * piece, 0, piece + 1 < times.length ? times[piece + 1] - times[piece] : 0).least));
}
