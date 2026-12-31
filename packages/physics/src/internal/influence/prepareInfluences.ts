import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";
import { DRAG } from "./DRAG";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidPull } from "./IFluidPull";
import type { IFluidRival } from "./IFluidRival";
import type { IFluidSurface } from "./IFluidSurface";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceOther } from "./IInfluenceOther";
import type { IPreparedInfluence } from "./IPreparedInfluence";
import type { IPreparedPush } from "./IPreparedPush";
import type { IStreamShare } from "./IStreamShare";
import { SETTLES } from "./SETTLES";
import { WATER } from "./WATER";
import { actsWithin } from "./actsWithin";
import { carriersOf } from "./carriersOf";
import { isUnheard } from "./isUnheard";
import { measureSolid } from "./measureSolid";
import { prepareFieldLaw } from "./prepareFieldLaw";
import { prepareFlowSolid } from "./prepareFlowSolid";
import { prepareFluidLaw } from "./prepareFluidLaw";
import { prepareForceGap } from "./prepareForceGap";
import { prepareForceLaw } from "./prepareForceLaw";
import { prepareFrameLoad } from "./prepareFrameLoad";
import { prepareFrameReader } from "./prepareFrameReader";
import { prepareStream } from "./prepareStream";
import { prepareTieLaw } from "./prepareTieLaw";
import { prepareWaveFrame } from "./prepareWaveFrame";
import type { createWaveFrameCache } from "./createWaveFrameCache";
import { reachLink } from "./reachLink";
import { shiftSurfaceLevel } from "./shiftSurfaceLevel";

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
  waveCache?: ReturnType<typeof createWaveFrameCache>,
  sample?: Parameters<typeof prepareFrameReader>[2],
  precisionFailure?: (error: RangeError) => never,
): {
  readonly influences: readonly IPreparedInfluence[]; readonly pushes: readonly IPreparedPush[];
  readonly assume: (body: number) => number;
  readonly weigh: (body: number) => readonly number[]; readonly fill: (
    body: number,
    source: number,
  ) => number;
} {
  type Law = AutoMoviePhysicsInfluencePreparing.ILaw;
  type Field = AutoMoviePhysicsInfluencePreparing.ILaw.IField;
  type Fluid = AutoMoviePhysicsInfluencePreparing.ILaw.IFluid;
  const influences: IPreparedInfluence[] = [];
  const pushes: IPreparedPush[] = [];
  /** The bodies whose movement has to be known to place some frames. */
  const list = (
    body: number,
    frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[],
  ): readonly number[] =>
    [...new Set([body, ...frames.flatMap((frame) => carriersOf(frame, bodies, false))])].filter(
      (one) => one >= 0,
    );

  /** Read frames, or tell once that the statement is left out. */
  const strangers: Set<number> = new Set();
  /** The statements whose open frames nobody takes, which is told as well. */
  const unheard: Set<number> = new Set();
  const readFrames = (
    { statement }: Law,
    frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[],
  ): readonly IFrameReader[] | null => {
    const readers: IFrameReader[] = [];
    for (const frame of frames) {
      const reader: IFrameReader | number = prepareFrameReader(frame, bodies, sample);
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
    if (!unheard.has(statement) && frames.some(isUnheard)) {
      unheard.add(statement);
      told.push(createFinding(
        producer, "missing", statement, "somebody who takes the seconds at which a rule names no single frame",
        `A frame of statement ${statement} is aimed or projected, and nobody takes the seconds at which that names no single frame. One is assumed there.`,
        "Give the frame an `undecided`, which takes each such second and why.",
      ));
    }
    return readers;
  };

  // One measure per immutable solid in this request. Only a fluid can
  // require its local centre, projected areas and placement.
  const measured = new Map<IAutoMovieRigSolid, ReturnType<typeof measureSolid>>();
  let hasFluid: boolean | undefined;
  function measure(solid: IAutoMovieRigSolid): ReturnType<typeof measureSolid> {
    let own = measured.get(solid);
    if (!own) {
      hasFluid ??= laws.some(({ type, during }) => type === "fluid" && actsWithin(during, interval));
      own = measureSolid(solid, hasFluid);
      measured.set(solid, own);
    }
    return own;
  }
  const volumes: number[][] = [];
  function volumeOf(body: number, link: number): number {
    const values = volumes[body] ?? (volumes[body] = []);
    const known = values[link];
    if (known !== undefined) return known;
    const volume = bodies[body]!.links[link]!.solids.reduce(
      (sum, solid) => sum + measure(solid).volume, 0,
    );
    values[link] = volume;
    return volume;
  }
  const masses: (readonly number[] | undefined)[] = [];
  const weigh = (body: number): readonly number[] => (masses[body] ??= bodies[body].links.map((
    { mass },
    link,
  ) => {
    if (mass !== null) return mass;
    const volume = volumeOf(body, link);
    const assumed = volume > 0 ? WATER * volume : 1;
    told.push(createFinding(
      producer, "missing", [bodies[body].body, link, assumed], "the mass of every link",
      `Link ${link} of body ${bodies[body].body} states no mass. ${assumed} kilograms are assumed.`, "Give the link a mass or its material a density.",
    ));
    return assumed;
  }));

  const selections = new Map<readonly IFlowSolid[], ReadonlySet<IFlowSolid>>();
  const flows: (IFlowSolid | null | undefined)[][][] = [];
  const selected = new Map<Fluid, Map<number, readonly IFlowSolid[]>>();
  /** A rival must share the same placed solid, even for a partial selection. */
  function readSolids(body: number, law: Fluid): readonly IFlowSolid[] {
    let byBody = selected.get(law);
    if (!byBody) {
      byBody = new Map();
      selected.set(law, byBody);
    }
    const known = byBody.get(body);
    if (known) return known;
    const result: IFlowSolid[] = [];
    const given = bodies[body]!;
    const links = flows[body] ?? (flows[body] = []);
    for (const [link, entry] of given.links.entries()) {
      const reached = reachLink(law, given.body, link);
      if (reached?.length === 0) continue;
      const cached = links[link] ?? (links[link] = []);
      const all = entry.solids;
      const indices = reached ? [...reached].sort((a, b) => a - b) : all.keys();
      for (const number of indices) {
        const solid = all[number];
        if (!solid) continue;
        let own = cached[number];
        if (own === undefined) {
          own = prepareFlowSolid(solid, link, measure(solid));
          cached[number] = own;
        }
        if (own) result.push(own);
      }
    }
    byBody.set(body, result);
    return result;
  }

  const seats: Map<Field | Fluid, IFrameReader | null> = new Map();
  /** The frame of a field or a fluid, or `null` where nothing tells how it moves. */
  function readSeat(law: Field | Fluid): IFrameReader | null {
    let seat: IFrameReader | null | undefined = seats.get(law);
    if (seat === undefined) {
      seat = readFrames(law, [law.type === "field" ? law.in : law.surface])?.[0] ?? null;
      seats.set(law, seat);
    }
    return seat;
  }

  // Rates, gap bounds and ordinary samples must use the same resolved
  // stream. Keep the declaration itself as the key for rival selection.
  const fluids = new Map<Fluid, Fluid>();
  function resolveFluid(source: Fluid): Fluid {
    const known = fluids.get(source);
    if (known) return known;
    const { density, viscosity, flow, shear, gusts, ...rest } = source;
    const resolved: Fluid = {
      ...rest,
      density,
      viscosity,
      flow: { x: flow.x, y: flow.y, z: flow.z },
      ...(shear && { shear: { reference: shear.reference, exponent: shear.exponent } }),
      ...(gusts && { gusts: { ...gusts } }),
    };
    fluids.set(source, resolved);
    return resolved;
  }

  const streams: Map<Fluid, IStreamShare | null> = new Map();
  /** The factor of the stream of a fluid, whose gusts are drawn once for all bodies. */
  function readStreamOf(law: Fluid): IStreamShare | null {
    let stream: IStreamShare | null | undefined = streams.get(law);
    if (stream === undefined) {
      stream = prepareStream(resolveFluid(law));
      streams.set(law, stream);
    }
    return stream;
  }

  const surfaces: Map<Fluid, IFluidSurface | null> = new Map();
  /** The surface of a fluid, or `null` where nothing tells how its frame moves. */
  const readSurface = (law: Fluid): IFluidSurface | null => {
    const known: IFluidSurface | null | undefined = surfaces.get(law);
    if (known !== undefined) return known;
    const baseRead: IFrameReader | null = readSeat(law);
    const levelCurve: IAutoMovieStagedCurve | null = law.level ?? null;
    const read: IFrameReader | null =
      baseRead && levelCurve
        ? ((): IFrameReader => {
            const levelValue: Float64Array = new Float64Array(1);
            const levelRate: Float64Array = new Float64Array(1);
            return (second, links, out) => {
              const shares = baseRead(second, links, out);
              shiftSurfaceLevel(levelCurve, second, out, levelValue, levelRate);
              return shares;
            };
          })()
        : baseRead;
    const onWaveWarnings = (
      warnings: readonly { readonly value: number; readonly reason: string; readonly fix: string }[],
    ): void => {
      for (const warning of warnings) {
        told.push(createFinding(
          producer,
          "range",
          [law.statement, warning.value],
          "a choppiness whose waves do not fold over",
          `Statement ${law.statement}: ${warning.reason}`,
          warning.fix,
          "warning",
        ));
      }
    };
    const wave: ReturnType<typeof prepareWaveFrame> | null = read && law.waves
      ? waveCache !== undefined
        ? waveCache.read(law.statement, law.waves, gravity, onWaveWarnings)
        : prepareWaveFrame(law.waves, gravity, onWaveWarnings, precisionFailure)
      : null;
    if (wave && typeof wave !== "function")
      told.push(createFinding(
        producer, "range", [law.statement, wave.value], "waves that a surface can have",
        `The waves of statement ${law.statement} cannot be read: ${wave.axis} is ${wave.value}. Its surface stays plain.`, wave.fix,
      ));
    const surface: IFluidSurface | null = read
      ? {
          read,
          volume: law.volume,
          ...(typeof wave === "function" ? { wave, change: wave.change } : { wave: null }),
        }
      : null;
    surfaces.set(law, surface);
    return surface;
  };

  /**
   * The fluids that fill their places around a body before a given one: those that end at a surface
   * first, and of two alike the one that is stated first.
   */
  const readRivals = (body: number, law: Fluid, place: number): readonly IFluidRival[] => {
    const own: readonly IFlowSolid[] = readSolids(body, law);
    const { body: number } = bodies[body];
    return laws.flatMap((other, index): readonly IFluidRival[] => {
      if (
        other.type !== "fluid" ||
        other === law ||
        !other.on.includes(number) ||
        (other.bounded === law.bounded ? index >= place : law.bounded)
      )
        return [];
      const { during, bounded, statement } = other;
      const both: IAutoMovieMotionInterval = overlapOf(during, law.during);
      if (!actsWithin(both, interval)) return [];
      const { start, end } = both;
      const solids = readSolids(body, other);
      let reached = selections.get(solids);
      if (reached === undefined) {
        reached = new Set(solids);
        selections.set(solids, reached);
      }
      if (!own.some((solid) => reached.has(solid))) return [];
      const surface: IFluidSurface | null = readSurface(other);
      if (!surface) return [];
      if (bounded === law.bounded)
        told.push(createFinding(
          producer, bounded ? "missing" : "conflict", [statement, law.statement, start, end], "one fluid at each place",
          `The fluids of statements ${statement} and ${law.statement} surround body ${number} between seconds ${start} and ${end}. Where both would be, only the first of them is.`,
          "Give them times that follow each other, or solids of their own.",
        ));
      // One without a surface takes all, wherever its frame is.
      return [{
        during, bounded, surface, solids: reached,
        frame: bounded ? other.surface : null, curve: bounded ? (other.level ?? null) : null,
      }];
    });
  };

  /** The fields that change the weight of a fluid around some links of a body. */
  function readPulls(body: number, law: Fluid, links: readonly number[]): readonly IFluidPull[] {
    const { body: number } = bodies[body]!;
    return laws.flatMap((field): readonly IFluidPull[] => {
      if (field.type !== "field" || !actsWithin(overlapOf(field.during, law.during), interval)) return [];
      const reached: ReadonlySet<number> = new Set(links.filter((link) => reachLink(field, number, link)?.length !== 0));
      if (reached.size === 0) return [];
      const read: IFrameReader | null = readSeat(field);
      return read
        ? [{ law: field, during: field.during, frame: field.in, curve: field.size, read, links: reached }]
        : [];
    });
  }

  for (const [source, law] of laws.entries()) {
    const { statement, during } = law;
    if (law.type === "impulse") {
      if (during.start < interval.start || during.start > interval.end)
        continue;
    } else if (!actsWithin(during, interval)) continue;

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
      const carriers: readonly number[] = carriersOf(at, bodies, true);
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
        if (law.type === "impulse") {
          const pulse = { ...law, force: law.impulse };
          const varies = prepareForceGap(pulse, load, readPlace, bodies);
          pushes.push({
            body, load, reads, law, place: readPlace, axes: readAxes,
            varies,
            ...(!varies && { enclosure: prepareForceGap(pulse, load, readPlace, bodies, true) }),
          });
        } else influences.push({ body, source, reads, others: [], law: prepareForceLaw(law, load, readPlace, readAxes, body, bodies) });
      }
      continue;
    }

    if (law.type === "tie") {
      const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [
        law.a,
        ...law.over,
        law.b,
      ];
      const own: readonly number[] = [
        ...new Set(frames.flatMap((frame) => carriersOf(frame, bodies, true))),
      ];
      if (own.length === 0) continue;
      const reads: readonly number[] = list(-1, frames);
      const readers: readonly IFrameReader[] | null = readFrames(law, frames);
      if (!readers) continue;
      const shortest: number = readLeast(law.length);
      if (shortest <= 0) {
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
        influences.push({
          body,
          source,
          reads,
          others: [],
          law: prepareTieLaw(law, body, bodies, readers),
        });
      continue;
    }

    const frame: AutoMoviePhysicsInfluencePreparing.IFrame = law.type === "field"
      ? law.in
      : law.surface;
    for (const [body, given] of bodies.entries()) {
      if (!law.on.includes(given.body)) continue;
      const read: IFrameReader | null = readSeat(law);
      if (!read) break;
      if (law.type === "field") {
        influences.push({
          body,
          source,
          reads: list(body, [frame]),
          others: [],
          law: prepareFieldLaw(law, body, bodies, weigh(body), read, (link) => volumeOf(body, link)),
        });
        continue;
      }
      const own: readonly IFlowSolid[] = readSolids(body, law);
      if (law.only && own.length === 0) continue;
      const fluid = resolveFluid(law);
      if (
        law.bounded &&
        fluid.density > THIN &&
        own.some(({ volume }) => volume === 0)
      )
        told.push(createFinding(producer, "missing", [statement, given.body, 0], "solids that bound a volume", `The fluid of statement ${statement} bears body ${given.body} by its volume, and one of its meshes is open. That mesh is assumed to displace 0 cubic metres.`, "Close the mesh, or give the link another solid for its volume."));
      const plain: readonly number[] = [...new Set(own.map(({ link }) => link))].filter(
        (link) => given.links[link].flow?.drag === undefined,
      );
      if (fluid.density > 0 && plain.length > 0)
        told.push(createFinding(
          producer, "missing", [statement, given.body, DRAG, ...plain], "how strongly a stream pushes each link",
          `Nobody states how strongly the fluid of statement ${statement} pushes ${plain.length === 1 ? "link" : "links"} ${plain.join(", ")} of body ${given.body}. ${DRAG} times half of the density times the squared speed and the area that is shown is taken.`,
          "State the `drag` of these links, where a trial tells another number.",
        ));
      /** The links that displace some of a fluid with a weight. */
      const borne: readonly number[] = fluid.density > 0
        ? [...new Set(own.flatMap(({ link, volume }) => (volume > 0 ? [link] : [])))]
        : [];
      // Only these swing on its surface.
      const swings: readonly number[] = law.bounded
        ? borne.filter((link) => given.links[link].flow?.settles === undefined)
        : [];
      if (swings.length > 0)
        told.push(createFinding(
          producer, "missing", [statement, given.body, SETTLES, ...swings], "how fast each link settles on a surface",
          `Nobody states how fast ${swings.length === 1 ? "link" : "links"} ${swings.join(", ")} of body ${given.body} ${swings.length === 1 ? "settles" : "settle"} on the fluid of statement ${statement}. A share of ${SETTLES} of critical damping is taken.`,
          "State the share as `settles` of these links.",
        ));
      const rivals: readonly IFluidRival[] = readRivals(body, law, source);
      const pulls: readonly IFluidPull[] = readPulls(body, law, borne);
      const others: readonly IInfluenceOther[] = [...rivals, ...pulls];
      influences.push({
        body,
        source,
        others,
        reads: list(body, [frame, ...others.flatMap(({ frame: one }) => (one ? [one] : []))]),
        law: prepareFluidLaw(
          fluid,
          body,
          bodies,
          own,
          readSurface(law)!,
          rivals,
          interval.end,
          gravity,
          pulls,
          readStreamOf(law),
          width,
        ),
      });
    }
  }
  return {
    influences,
    pushes,
    weigh,
    assume: (body) => {
      let volume: number = 0;
      for (const link of bodies[body]!.links)
        for (const solid of link.solids) volume += measure(solid).volume;
      return volume > 0 ? WATER * volume : 1;
    },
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

/** The time that two have in common. It ends before it begins where there is none. */
function overlapOf(a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): IAutoMovieMotionInterval {
  return { start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) };
}

/** Read the least value of a curve of one number. */
function readLeast({ times, coefficients, repeats, terminal }: IAutoMovieStagedCurve): number {
  if (times.length === 0) return 0;
  let least = Infinity;
  for (let piece = 0; piece + 1 < times.length; ++piece)
    least = Math.min(least, AutoMovieGeometryCubicPieceOperations.cubicRange(
      coefficients, 4 * piece, 0, times[piece + 1] - times[piece],
    ).least);
  // Every repeated piece shifts by the same rise. Only the last pass
  // has a terminal hold, even when earlier passes have a smaller value.
  const rise = repeats ? (repeats.count - 1) * repeats.rise[0] : 0;
  const held = terminal ? terminal[0] + rise : Infinity;
  return Math.min(least + Math.min(0, rise), held);
}
