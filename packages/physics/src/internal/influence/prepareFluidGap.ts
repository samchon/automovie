import type { IAutoMovieRigFlow } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import { DRAG } from "./DRAG";
import { FRAME } from "./FRAME";
import { FRAME_GAPS } from "./FRAME_GAPS";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidPull } from "./IFluidPull";
import type { IFluidRival } from "./IFluidRival";
import type { IFluidSurface } from "./IFluidSurface";
import type { IGapCase } from "./IGapCase";
import type { IInfluenceGap } from "./IInfluenceGap";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { ILeverGap } from "./ILeverGap";
import type { IMovedFrame } from "./IMovedFrame";
import type { IMovedWater } from "./IMovedWater";
import type { IShareLeft } from "./IShareLeft";
import type { ISoakGap } from "./ISoakGap";
import type { IStreamShare } from "./IStreamShare";
import type { IWaveGap } from "./IWaveGap";
import type { IWayGap } from "./IWayGap";
import { SETTLES } from "./SETTLES";
import { actsAt } from "./actsAt";
import { addGap } from "./addGap";
import { bearGap } from "./bearGap";
import { boundMeeting } from "./boundMeeting";
import { boundOver } from "./boundOver";
import { boundStray } from "./boundStray";
import { carryBound } from "./carryBound";
import { dragGap } from "./dragGap";
import { leaveParts } from "./leaveParts";
import { levelGap } from "./levelGap";
import { leverGap } from "./leverGap";
import { meetGap } from "./meetGap";
import { prepareFieldGap } from "./prepareFieldGap";
import type { preparePull } from "./preparePull";
import { prepareWaterGap } from "./prepareWaterGap";
import { pushGap } from "./pushGap";
import { readPoint } from "./readPoint";
import { readSpeed } from "./readSpeed";
import { readStream } from "./readStream";
import { restBound } from "./restBound";
import { sizeTimes } from "./sizeTimes";
import { soakGap } from "./soakGap";
import { streamGap } from "./streamGap";
import { waveGap } from "./waveGap";
import { wayGap } from "./wayGap";

type Place = readonly [number, number, number];
type FieldGap = NonNullable<ReturnType<typeof prepareFieldGap>>;

/**
 * Prepare how far what a fluid does to a body can differ between two near states over a time.
 *
 * It follows the law part by part: the weight of what each solid displaces, the damping while it breaks the surface, the push of
 * the stream, the lift of a spin and the drag of the turn. The damping, the push against the stream and the drag of the turn are
 * losses where the state does not move the fluid itself.
 *
 * Each change is one at the same second. What it is multiplied by counts with the greatest size that it can have in the time.
 *
 * What the fluids before this one leave of a solid differs by no more than their shares. A fluid that fills all space has that share.
 * One with a surface has it or its own wet share, whichever is less, and `leaveParts` bounds how the parts share it.
 *
 * @param body Place of the body in the request.
 * @param solids The solids of the body that the fluid reaches.
 * @param own Its surface.
 * @param rivals The fluids that fill their places before this one.
 * @param until End of the time that is asked.
 * @param pulls The fields that change its weight beside gravity.
 * @param pull Reads that weight.
 * @param balls The radius of the ball as which a centre pulls each part that is borne by itself, metres. A solid without one is
 *   pulled at a point.
 * @param vary The factor of its mean stream, or `null` for 1.
 * @param width Metres of depth over which a face that lies level comes in at least.
 * @returns The bound, or `null` where nothing tells how far something goes that it reads or how steep its waves are.
 */
export function prepareFluidGap(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  solids: readonly IFlowSolid[],
  own: IFluidSurface,
  rivals: readonly IFluidRival[],
  until: number,
  pulls: readonly IFluidPull[],
  pull: ReturnType<typeof preparePull>,
  balls: ReadonlyMap<IFlowSolid, number>,
  vary: IStreamShare | null,
  width: number,
): IInfluenceLaw["varies"] {
  const { density, viscosity, bounded } = law;
  const seat: ReturnType<typeof prepareWaterGap> = prepareWaterGap(law.surface, law.level ?? null, own, bodies);
  if (seat === null) return null;
  const fields: { readonly source: IFluidPull; readonly read: FieldGap }[] = [];
  for (const source of pulls) {
    const read: FieldGap | null = prepareFieldGap(source.law, bodies, source.read);
    if (read === null) return null;
    fields.push({ source, read });
  }
  /** How far the surface of each fluid before this one goes. `null` where it has none, or nothing tells that or how steep it is. */
  const borders = rivals.map(({ frame, curve, surface }) => (frame === null ? null : prepareWaterGap(frame, curve, surface, bodies)));

  return (given) => {
    const { second, length, links, gaps, bounds }: IGapCase = given;
    const water: IMovedWater = seat(given);
    const { frame: carrier }: IMovedWater = water;
    /** Whether the state moves nothing but the body. */
    const isStill: boolean = water.moved.slip === 0 && water.moved.spin === 0 && density >= 0;
    /** The weight of the fluid, read where the first solid displaces something. */
    let weights: Weigh | undefined;
    let sum: IInfluenceGap = levelGap(0);
    for (const solid of solids) {
      const { link, centre, volume }: IFlowSolid = solid;
      const holder: IMovedFrame = {
        frame: links[body]!.subarray(FRAME * link, FRAME * (link + 1)),
        moved: gaps(body, link),
        goes: bounds(body, link),
      };
      const left: IShareLeft = leave(given, solid, holder);
      if (left.greatest === 0) continue;
      const soak: ISoakGap | null = bounded ? soakGap(solid, holder, water, width, length) : null;
      if (soak !== null && soak.greatest === 0) continue;
      /** The share of the solid in this fluid, which is the lesser one of what is left and what is wet. */
      const share: Pick<ISoakGap, "greatest" | "change"> = soak === null
        ? left
        : left.least >= soak.greatest
          ? soak
          : { greatest: Math.min(left.greatest, soak.greatest), change: Math.max(left.change, soak.change) };

      const known: IAutoMovieRigFlow = bodies[body]!.links[link]!.flow ?? {};
      const middle: Place = readPoint(holder.frame, 0, centre);
      const heart: Pick<IMovedFrame, "moved" | "goes"> = {
        moved: FRAME_GAPS.carry(holder.moved, FRAME_GAPS.stay(centre)),
        goes: carryBound(holder.goes, restBound(centre)),
      };
      const lever: ILeverGap = leverGap(given, middle, null, boundStray(given, body, link, centre));
      const bears: number = Math.abs(density) * volume * (1 + SPARE);
      if (bears > 0) {
        weights ??= prepareWeight(given);
        const weigh: Weigh = weights;
        const ball: number = balls.get(solid) ?? 0;
        if (soak === null) {
          const { read, change, strays } = weigh(link, middle, heart.moved.place, ball, heart.goes.speed);
          const heavy: number = (read + strays) * (1 + SPARE);
          const differs: number = (sizeTimes(share.greatest, change) + sizeTimes(share.change, heavy)) * (1 + SPARE);
          sum = pushGap(
            sum,
            lever,
            sizeTimes(bears, sizeTimes(share.greatest, heavy + change) * (1 + SPARE)) * (1 + SPARE),
            { placed: sizeTimes(bears, differs) * (1 + SPARE), sped: 0, driven: 0 },
          );
        } else {
          const settles: number = known.settles ?? SETTLES;
          sum = bearGap(
            sum,
            { ...soak, parts: leaveParts(soak, left) },
            holder.frame,
            water,
            length,
            (bears / 8) * (1 + SPARE),
            Math.abs(settles),
            isStill && settles >= 0,
            ({ spot, place }) => leverGap(given, place, null, boundStray(given, body, link, spot)),
            ({ place, moved, goes }) => weigh(link, place, moved.place, ball, goes.speed),
          );
        }
      }
      sum = pushSolid(solid, known, share, middle, heart, holder, lever, sum);
    }
    return sum;

    /**
     * Add the push of the stream on a solid, the lift of its spin and the drag of its turn.
     *
     * @param share The greatest share of the solid in the fluid, and how far that differs.
     * @param heart How its middle goes.
     * @param holder Its link.
     */
    function pushSolid(
      { shown, volume }: IFlowSolid,
      known: IAutoMovieRigFlow,
      { greatest: most, change: differs }: Pick<ISoakGap, "greatest" | "change">,
      middle: Place,
      heart: Pick<IMovedFrame, "moved" | "goes">,
      holder: IMovedFrame,
      lever: ILeverGap,
      before: IInfluenceGap,
    ): IInfluenceGap {
      const drag: number = known.drag ?? DRAG;
      const isLoss: boolean = isStill && viscosity >= 0;
      const wide: number = 2 * Math.sqrt((shown[0] + shown[1] + shown[2]) / (3 * Math.PI)) * (1 + SPARE);
      const { frame, moved, goes }: IMovedFrame = holder;
      const [vx, vy, vz]: Place = readSpeed(frame, middle);
      const way: IWayGap = wayGap(water, middle, heart.moved.place, heart.goes.speed, length);
      const { far }: IWayGap = way;
      /** What the waves move near the middle, and what flows over them. */
      const { plane, change: waved, strays: waves, fastest }: IWaveGap = waveGap(water, middle, way, length);
      const [wx, wy, wz]: Place = readStream(law, vary, second, carrier, plane, middle);
      const mean: ReturnType<typeof streamGap> = streamGap(law, vary, given, water, middle, way);
      const flows: typeof mean = {
        change: (mean.change + waved.flow) * (1 + SPARE),
        strays: (mean.strays + waves.flow) * (1 + SPARE),
        greatest: (mean.greatest + fastest) * (1 + SPARE),
      };
      /** Greatest speed against the stream and greatest spin against the fluid in the state that is read. */
      const passes: number = boundMeeting(upperHypot3(vx - wx, vy - wy, vz - wz), heart.goes, water.goes, far, length, flows);
      const spin: number = boundOver(
        upperHypot3(frame[15]! - carrier[15]!, frame[16]! - carrier[16]!, frame[17]! - carrier[17]!),
        goes.twist + water.goes.twist,
        length,
        (goes.turning + water.goes.turning) * (1 + SPARE),
      );
      const swings = {
        placed: (moved.sway + water.moved.sway) * (1 + SPARE),
        sped: (moved.spin + water.moved.spin) * (1 + SPARE),
      };
      const meets: ReturnType<typeof meetGap> = meetGap(far, heart.moved, water.moved);
      const { read, greatest, change }: ReturnType<typeof dragGap> = dragGap(
        {
          drag: 0.5 * Math.abs(density * drag) * (1 + SPARE),
          slow: 3 * Math.PI * Math.abs(viscosity) * wide * (1 + SPARE),
          lift: Math.abs(density * volume * (known.lift ?? 0)) * (1 + SPARE),
        },
        passes,
        { placed: (meets.placed + flows.change) * (1 + SPARE), sped: meets.sped },
        spin,
        swings,
        moved.turn,
        shown,
        isLoss && drag >= 0,
      );
      const pushed: IInfluenceGap = pushGap(before, lever, sizeTimes(most, greatest) * (1 + SPARE), {
        placed: (sizeTimes(most, change.placed) + sizeTimes(differs, read)) * (1 + SPARE),
        sped: sizeTimes(most, change.sped) * (1 + SPARE),
        driven: sizeTimes(most, change.driven) * (1 + SPARE),
      });
      const slows: number = Math.PI * Math.abs(viscosity) * wide * wide * wide * (1 + SPARE);
      const sped: number = sizeTimes(slows, sizeTimes(most, swings.sped)) * (1 + SPARE);
      return {
        force: pushed.force,
        moment: addGap(pushed.moment, {
          placed: sizeTimes(slows, sizeTimes(most, swings.placed) + sizeTimes(differs, spin)) * (1 + SPARE),
          sped,
          driven: isLoss ? 0 : sped,
        }),
      };
    }
  };

  /**
   * Bound the share that the fluids before this one leave of a solid. It is 1 less their own shares and not below 0, so it differs
   * by no more than these do in sum.
   */
  function leave(given: IGapCase, solid: IFlowSolid, holder: IMovedFrame): IShareLeft {
    const { second, length }: IGapCase = given;
    /** The least and the greatest sum of what they take, and how far it differs. */
    let [least, greatest, change]: [number, number, number] = [0, 0, 0];
    for (const [index, { during, bounded: ends, solids: reached }] of rivals.entries()) {
      if (!reached.has(solid) || !actsAt(during, second, until)) continue;
      if (!ends) return NOTHING;
      const border: ReturnType<typeof prepareWaterGap> = borders[index]!;
      const taken: typeof ANY = border === null ? ANY : soakGap(solid, holder, border(given), width, length);
      if (taken.greatest === 0) continue;
      if (taken.least === 1) return NOTHING;
      least += taken.least;
      greatest += taken.greatest;
      change = (change + taken.change) * (1 + SPARE);
    }
    return {
      least: greatest === 0 ? 1 : Math.max(0, 1 - greatest - SPARE * (1 + greatest)),
      greatest: Math.max(0, Math.min(1, 1 - least + SPARE * (1 + least))),
      change: Math.min(1, change),
    };
  }

  /** Read the frames of all fields that pull the fluid at a second once. */
  function prepareWeight(given: IGapCase): Weigh {
    const weigh: ReturnType<typeof pull> = pull(given.second, given.links);
    const acting = fields
      .filter(({ source: { during } }) => actsAt(during, given.second, until))
      .map(({ source: { links: reached }, read }) => ({ reached, read: read(given) }));
    return (link, place, moved, ball, speed) => {
      const [x, y, z] = weigh(link, place, ball);
      let [change, strays]: [number, number] = [0, 0];
      for (const { reached, read } of acting) {
        if (!reached.has(link)) continue;
        const own: ReturnType<typeof read> = read(place, moved, ball, speed);
        change = (change + own.change) * (1 + SPARE);
        strays = (strays + own.strays) * (1 + SPARE);
      }
      return { read: upperHypot3(x, y, z), change, strays };
    };
  }
}

/** What is left of a solid that others take whole. */
const NOTHING: IShareLeft = { least: 0, greatest: 0, change: 0 };

/** What a fluid takes of a solid while nothing tells where its surface is: any share, and another one in each state. */
const ANY: Pick<ISoakGap, "least" | "greatest" | "change"> = { least: 0, greatest: 1, change: 1 };

/**
 * Bound the weight of a kilogram of the fluid around a link, at a place that can differ by some metres and as the mean over a ball.
 *
 * @param speed Greatest speed of the place, metres per second.
 * @returns Its size at the begin in the state that is read, how far it differs at the same second, and how far that of the state
 *   that is read goes from the begin over the time, metres per second squared.
 */
type Weigh = (
  link: number,
  place: Place,
  moved: number,
  ball: number,
  speed: number,
) => { readonly read: number; readonly change: number; readonly strays: number };
