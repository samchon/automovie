import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import { FRAME_BLUR } from "../influence/FRAME_BLUR";
import type { IFrameReader } from "../influence/IFrameReader";
import type { ILengthRates } from "../influence/ILengthRates";
import type { INumberRates } from "../influence/INumberRates";
import type { IPlaceRates } from "../influence/IPlaceRates";
import type { IRateTime } from "../influence/IRateTime";
import type { IRates } from "../influence/IRates";
import type { IWaterRates } from "../influence/IWaterRates";
import { addRates } from "../influence/addRates";
import { boundSizeRates } from "../influence/boundSizeRates";
import { boundTurned } from "../influence/boundTurned";
import { coverRates } from "../influence/coverRates";
import { inFluidOutline } from "../influence/inFluidOutline";
import { lengthRates } from "../influence/lengthRates";
import { multiplyRates } from "../influence/multiplyRates";
import { numberRates } from "../influence/numberRates";
import { prepareFieldRates } from "../influence/prepareFieldRates";
import { prepareShoreDistance } from "../influence/prepareShoreDistance";
import { prepareWaterRates } from "../influence/prepareWaterRates";
import { rangeVectors } from "../influence/rangeVectors";
import { rateOfRates } from "../influence/rateOfRates";
import { scaleRates } from "../influence/scaleRates";
import { stillRates } from "../influence/stillRates";
import { streamRates } from "../influence/streamRates";
import type { ILagTime } from "./ILagTime";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseLaw } from "./ILooseLaw";
import { leadFrame } from "./leadFrame";
import { readLawFrame } from "./readLawFrame";

/**
 * Prepare how fast what `pullPoints` reads can change at the points of a part: the weight, the fields, and the push and the lift
 * of the fluid that holds them.
 *
 * All points of a part share one bound, so only their places at both ends are read one by one. The frames, the fields and the
 * fluid are bounded as they are for whole bodies.
 *
 * @returns The bound for the points of a part, with how fast these are carried. `null` where nothing bounds a law, where waves run
 *   over the fluid, where a law begins or ends, or where a point may come into a fluid or out of it.
 */
export function prepareLagPull(
  one: ILooseCase,
): (matter: number, points: readonly ILooseLag.IPoint[], goes: IRates, time: ILagTime) => ILengthRates | null {
  const { laws, movers, props: { gravity } } = one;
  const weight: number = upperHypot3(gravity.x, gravity.y, gravity.z);
  const bodies: readonly { readonly body: number }[] = movers.map((_, body) => ({ body }));
  /** Begin of the time that is bounded. What jumps there counts as it goes on, and at the end as it was. */
  let begins: number = 0;
  const prepared: readonly ILagLaw[] = laws.map((pull) => {
    const { law, frame, wave, matters } = pull;
    const base = { pull, matters, during: law.during };
    const led: AutoMoviePhysicsInfluencePreparing.IFrame | null = leadFrame(law.type === "field" ? law.in : law.surface, frame);
    if (led === null) return { ...base, field: null, fluid: null };
    const read: IFrameReader = (second, _links, out) => {
      out.set(readLawFrame(one, pull, NONE, NONE, second, second === begins ? "right" : "left"));
      return null;
    };
    if (law.type === "field")
      return { ...base, field: prepareFieldRates({ ...law, in: led }, bodies, read), fluid: null };
    const water: ReturnType<typeof prepareWaterRates> = wave === null
      ? prepareWaterRates(led, law.level ?? null, { read, wave: null }, bodies)
      : null;
    return { ...base, field: null, fluid: water && { law, water, shore: prepareShoreDistance(law.volume) } };
  });

  return (matter, points, goes, { from, to, begun, ended, movers: links }) => {
    const seconds: number = to - from;
    begins = from;
    const time: IRateTime = { from, to, seconds, begun: [], ended: [], links };
    const acting: readonly ILagLaw[] = prepared.filter(
      ({ matters, during }) => matters.includes(matter) && during.start < to && during.end > from,
    );
    if (acting.some(({ during }) => during.start > from || during.end < to)) return null;

    const places: ReadonlyMap<ILooseLag.IPoint, IPlaceRates> = new Map(
      acting.length === 0
        ? []
        : points.map((point) => {
            const [at, end]: readonly number[] = [3 * point.point, 3 * point.point + 3];
            return [point, { from: [...begun.carried.subarray(at, end)], to: [...ended.carried.subarray(at, end)], goes }];
          }),
    );
    let falls: IRates = stillRates(weight);
    for (const { pull: { law }, field } of acting) {
      if (law.type !== "field") continue;
      if (field === null) return null;
      const bound: ReturnType<typeof field> = field(time);
      const [first, ...others]: readonly IRates[] = (law.central === 0 ? points.slice(0, 1) : points)
        .map((point) => bound(places.get(point)!, 0));
      falls = addRates(falls, coverRates(first!, ...others));
    }
    const sums: IRates[] = [];
    let left: readonly ILooseLag.IPoint[] = points;
    for (const bounded of [true, false])
      for (const { pull, fluid } of acting) {
        const { law } = pull;
        if (law.type !== "fluid" || law.bounded !== bounded || left.length === 0) continue;
        if (fluid === null) return null;
        const water: IWaterRates = fluid.water(time);
        const met: readonly IWaterRates.IMeeting[] = water.meet(left.map((point) => places.get(point)!));
        const [held, free]: [number[], ILooseLag.IPoint[]] = [[], []];
        for (const [index, point] of left.entries()) {
          const holds: boolean | null = bounded
            ? isHeld(fluid, water, met[index]!, places.get(point)!, seconds)
            : true;
          if (holds === null) return null;
          if (holds) held.push(index);
          else free.push(point);
        }
        if (held.length > 0) {
          const push: IRates | null = pushOf(pull, law, water, held.map((index) => met[index]!), held.map((index) => left[index]!), time);
          if (push === null) return null;
          sums.push(push);
        }
        left = free;
      }
    if (left.length > 0) sums.push(falls);
    const [first, ...others]: readonly IRates[] = sums;
    return rangeVectors(begun.pulls, ended.pulls, offsetsOf(points), coverRates(first!, ...others), seconds);

    /** Bound the push of a fluid on the points that it holds, with what it leaves of their weight. `null` where nothing does. */
    function pushOf(
      { vary }: ILooseLaw,
      { size, flow, shear, density }: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
      water: IWaterRates,
      met: readonly IWaterRates.IMeeting[],
      held: readonly ILooseLag.IPoint[],
      { from: start, to: stop }: IRateTime,
    ): IRates | null {
      const [first, ...others]: readonly IWaterRates.IMeeting[] = met;
      const cover = (read: (one: IWaterRates.IMeeting) => IRates): IRates => coverRates(read(first!), ...others.map(read));
      let streams: IRates = cover(({ speed }) => speed);
      const stream: number = boundTurned(flow);
      if (stream > 0) {
        const harmonics: ArrayLike<number> | undefined = vary === null ? EVEN : vary.harmonics;
        if (harmonics === undefined) return null;
        const up: INumberRates = {
          ...first!.up,
          least: Math.min(...met.map((one) => one.up.least)),
          greatest: Math.max(...met.map((one) => one.up.greatest)),
          rates: cover((one) => one.up.rates),
        };
        const share: IRates = vary === null
          ? stillRates(1)
          : streamRates(shear, { harmonics }, { local: cover(({ local }) => local), up }, seconds);
        streams = addRates(
          streams,
          scaleRates(multiplyRates(multiplyRates(boundSizeRates(size, start, stop), water.turn), share), stream),
        );
      }
      const passing: ILengthRates = rangeVectors(
        begun.passes!,
        ended.passes!,
        offsetsOf(held),
        addRates(rateOfRates(goes), streams),
        seconds,
      );
      return addRates(
        scaleRates(falls, Math.max(...held.map(({ takes }) => Math.abs(1 - density * takes))) + SPARE),
        scaleRates(
          multiplyRates(lengthRates(passing, seconds), passing.vector),
          density * Math.max(...held.map(({ faces }) => faces)),
        ),
      );
    }
  };
}

/** Tell whether a fluid with a surface holds a point over the whole time, or at no second of it. `null` where it may change. */
function isHeld(
  { law: { volume }, shore }: ILagFluid,
  { carriers: [first] }: IWaterRates,
  { height, local }: IWaterRates.IMeeting,
  { from, to, goes }: IPlaceRates,
  seconds: number,
): boolean | null {
  if (height.least > 0) return false;
  let isSure: boolean = height.greatest <= 0;
  if (volume?.bedY !== undefined) {
    const over: INumberRates = numberRates(from[1]! - volume.bedY, to[1]! - volume.bedY, goes, seconds);
    if (over.greatest < 0) return false;
    isSure &&= over.least >= 0;
  }
  if (shore !== null) {
    // Beside the way it goes, both readings of the frame may be off.
    const way: number = (seconds * local.terms[1]! + 2 * local.rest) * (1 + SPARE) +
      (4 * FRAME_BLUR + SPARE) * (goes.terms[0]! + local.terms[0]!);
    if (!(shore(first, from) * (1 - SPARE) > way)) return null;
    if (!inFluidOutline(volume!, first, from[0]!, from[1]!, from[2]!)) return false;
  }
  return isSure ? true : null;
}

function offsetsOf(points: readonly ILooseLag.IPoint[]): readonly number[] {
  return points.map(({ point }) => 3 * point);
}

/** A law with what bounds it. Nothing does where both are `null`. */
interface ILagLaw extends Pick<ILooseLaw, "matters"> {
  readonly pull: ILooseLaw;
  readonly during: ILooseLaw["law"]["during"];
  readonly field: ReturnType<typeof prepareFieldRates>;
  readonly fluid: ILagFluid | null;
}

interface ILagFluid {
  readonly law: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid;
  readonly water: NonNullable<ReturnType<typeof prepareWaterRates>>;
  readonly shore: ReturnType<typeof prepareShoreDistance>;
}

const NONE: Float64Array = new Float64Array(0);

/** The gusts of a stream that has none. */
const EVEN: readonly number[] = [];
