import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPitch } from "../foot-support/humanFootPitch";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { WALK_REACH_FADE } from "../locomotion/WALK_REACH_FADE";
import { WALK_TICK } from "../locomotion/WALK_TICK";
import { prepareWalkLegAnkleRange } from "../locomotion/prepareWalkLegAnkleRange";
import { prepareWalkReachSwingPrepareFlexion } from "../locomotion/prepareWalkReachSwingPrepareFlexion";
import { walkReachPrepareSwing } from "../locomotion/walkReachPrepareSwing";
import { prepareHumanKeyReader } from "../prepared-tracks/prepareHumanKeyReader";
import { ZERO } from "../reference-frames/ZERO";
import { type IWalkFootEnd } from "../walk-foot-contacts/IWalkFootEnd";
import { type IWalkFootSwing } from "../walk-foot-contacts/IWalkFootSwing";
import { WALK_FOOT_LEAVING_PITCH as LEAVING } from "../walk-foot-contacts/WALK_FOOT_LEAVING_PITCH";
import { WALK_FOOT_RISING_PITCH as RISING } from "../walk-foot-contacts/WALK_FOOT_RISING_PITCH";
import { WALK_FOOT_STRIKING_PITCH as STRIKING } from "../walk-foot-contacts/WALK_FOOT_STRIKING_PITCH";
import { WALK_NATIVE_SWING_LIFT } from "../walk-foot-contacts/WALK_NATIVE_SWING_LIFT";
import { flatWalkFootKey as flat } from "../walk-foot-contacts/flatWalkFootKey";
import { prepareWalkFootSwing } from "../walk-foot-contacts/prepareWalkFootSwing";
import { prepareWalkFootTakeoff } from "../walk-foot-contacts/prepareWalkFootTakeoff";
import type { IHumanWalkPlan } from "../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkPrint } from "../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkStep } from "../walk-footprints/IHumanWalkStep";
import type { IHumanWalkBearing } from "./IHumanWalkBearing";
import type { IHumanWalkFootTracks } from "./IHumanWalkFootTracks";
import type { IWalkFootSpan } from "./prepare-human-walk-foot-tracks/IWalkFootSpan";
import type { IWalkSwingPelvis } from "./prepare-human-walk-foot-tracks/IWalkSwingPelvis";
import { bake } from "./prepare-human-walk-foot-tracks/bake";
import { preparePivot } from "./prepare-human-walk-foot-tracks/preparePivot";
import { prepareTerrainClearance } from "./prepare-human-walk-foot-tracks/prepareTerrainClearance";
import { stepsBackward } from "./prepare-human-walk-foot-tracks/stepsBackward";

/**
 * Prepare native walk foot tracks on the planned footfalls.
 *
 * The heel and toe each hold their own world point while the ankle pitches.
 * The swing joins those same placements and clears the floor, limiting the
 * pitch against the already keyed hip while preserving the sole trajectory.
 * The forefoot rocker leaves the floor still turning, at the rate its last
 * interval turns, and the swing leaves with the ankle's velocity and the pitch
 * and toe rates the rocker has there, so the ankle keeps up with the
 * travelling hip from toe-off rather than gathering speed from rest.
 * All geometry is baked before the evaluator closes the leg.
 *
 * @param body The measured body and its canonical sole geometry.
 * @param side The foot whose track is prepared.
 * @returns The plan stage. Its hip and pelvis read seconds from the first
 *   lift, while its start and end are action seconds.
 */
export function prepareHumanWalkFootTracks(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  plan: IHumanWalkPlan,
  hip: (time: number) => IAutoMovieVector3,
  pelvis: (time: number) => IWalkSwingPelvis,
  start: number,
  end: number,
) => IHumanWalkFootTracks {
  const heel: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "heel");
  const toe: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "toe");
  const ball: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "ball");
  const offsets: Record<IAutoMovieMotionHumanFoot.Socket, (toes: number) => IAutoMovieVector3> =
    { heel, ball, toe };
  const lever: number = Math.max(
    AutoMovieEngineVector3.length(heel(0)),
    AutoMovieEngineVector3.length(ball(0)),
    AutoMovieEngineVector3.length(toe(0)),
  );
  const lowest: ReturnType<typeof prepareWalkFootTakeoff> =
    prepareWalkFootTakeoff(body, side);
  const ankleRange: ReturnType<typeof prepareWalkLegAnkleRange> =
    prepareWalkLegAnkleRange(body);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (plan, hip, pelvis, start, end): IHumanWalkFootTracks => {
    const terrain: IHumanWalkPlan["ground"] = plan.ground;
    const clearanceAt: IWalkFootSwing["clearanceAt"] =
      terrain === undefined
        ? undefined
        : prepareTerrainClearance(body, side, terrain.height);
    const spans: IWalkFootSpan[] = [];
    const bearing: IHumanWalkBearing[] = [];
    const own: readonly IHumanWalkStep[] = plan.steps.filter(
      (step: IHumanWalkStep): boolean => step.side === side,
    );
    let footprint: IHumanWalkPrint = plan.entered.find(
      (print: IHumanWalkPrint): boolean => print.side === side,
    )!;
    const backward: readonly boolean[] = own.map(
      (step: IHumanWalkStep, i: number): boolean =>
        stepsBackward(i === 0 ? footprint : own[i - 1]!, step),
    );
    const backwardSwing: ReturnType<typeof walkReachPrepareSwing> | undefined =
      backward.includes(true) ? walkReachPrepareSwing(body, side) : undefined;
    const thigh: ReturnType<typeof prepareWalkReachSwingPrepareFlexion> | undefined =
      backwardSwing === undefined
        ? undefined
        : prepareWalkReachSwingPrepareFlexion(body, side);
    let time: number = 0;
    let strike: number = 0;
    const until: number = Math.max(plan.end, end - start);
    function hold(from: number, to: number, foot: IWalkFootEnd): void {
      if (to > from) spans.push({ start: from, end: to, hold: foot });
    }
    function plant(
      from: number,
      to: number,
      socket: IAutoMovieMotionHumanFoot.Socket,
    ): void {
      // The final landing is carried out even when there is no closing hold.
      if (to > from || (from === to && to === until))
        bearing.push({ start: from, end: to, socket });
    }
    function onHeel(until: number, down: IWalkFootEnd): void {
      const flatAt: number = Math.min(until, time + 0.2 * plan.period);
      if (strike < 0 && flatAt > time) {
        const rock: (pitch: number) => IWalkFootEnd =
          preparePivot(down, footprint, heel, false);
        const pitch: number = strike;
        spans.push({
          start: time,
          end: flatAt,
          read: (u: number): IWalkFootEnd => rock(pitch * (1 - share(u))),
        });
        hold(flatAt, until, down);
      } else hold(time, until, down);
      plant(time, until, "heel");
    }
    for (const [i, step] of own.entries()) {
      const down: IWalkFootEnd = flat(footprint, time);
      const pushAt: number = Math.max(time, step.lifts - 0.4 * plan.period);
      onHeel(pushAt, down);
      let from: IWalkFootEnd = down;
      let leaving: Pick<IWalkFootSwing, "velocity" | "rates"> = {
        velocity: ZERO,
      };
      if (step.lifts > pushAt) {
        const rock: (pitch: number) => IWalkFootEnd =
          preparePivot(down, footprint, toe, true);
        // The rocker leaves the floor turning at the rate of its last
        // interval, the secant from the rise's key to the leaving pitch.
        const pitch: (u: number) => readonly number[] = prepareHumanKeyReader({
          type: "scalar",
          keys: [
            { type: "stop", time: 0, value: 0 },
            { type: "pass", time: 0.5, value: RISING },
            {
              type: "velocity",
              time: 1,
              value: LEAVING,
              velocity: (LEAVING - RISING) / 0.5,
            },
          ],
        });
        const pushed: (u: number) => IWalkFootEnd = (u: number): IWalkFootEnd =>
          rock(pitch(u)[0]!);
        spans.push({
          start: pushAt,
          end: step.lifts,
          read: pushed,
        });
        plant(pushAt, step.lifts, "toe");
        from = pushed(1);
        // The swing leaves with the rocker's own motion over its last tick,
        // as a running swing reads its stance's (`walkSwing`).
        const tick: number = Math.min(WALK_TICK, step.lifts - pushAt);
        const before: IWalkFootEnd = pushed(1 - tick / (step.lifts - pushAt));
        leaving = {
          velocity: AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(from.ankle, before.ankle),
            1 / tick,
          ),
          rates: {
            pitch:
              (humanFootPitch(from.rotation) - humanFootPitch(before.rotation)) /
              tick,
            toes: (from.toes - before.toes) / tick,
          },
        };
      }
      const landing: IWalkFootEnd = flat(step, step.lands);
      const range: ReturnType<typeof ankleRange> = ankleRange(step.yaw);
      const rock: (pitch: number) => IWalkFootEnd =
        preparePivot(landing, step, heel, false);
      strike = 0;
      if (step !== plan.steps.at(-1)) {
        const limited: IAutoMovieQuaternion = range(
          hip(step.lands),
          landing.ankle,
          rock(-STRIKING).rotation,
        );
        const relative: IAutoMovieQuaternion = step.rotation === undefined
          ? limited
          : AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(landing.rotation),
              limited,
            );
        strike = Math.min(0, -humanFootPitch(relative));
      }
      const to: IWalkFootEnd = rock(strike);
      const span: number = step.lands - step.lifts;
      const swing: (u: number) => IAutoMovieMotionHumanWalkFoot.IFoot =
        prepareWalkFootSwing(body, side, {
          from,
          to,
          end: span,
          ...leaving,
          lift: WALK_NATIVE_SWING_LIFT,
          settles: true,
          impact: false,
          ...(clearanceAt === undefined ? {} : { clearanceAt }),
        });
      const flexion: number | undefined = backward[i]
        ? thigh!(pelvis(step.lifts), from.ankle)
        : undefined;
      const departure: (toes: number) => IAutoMovieVector3 =
        offsets[lowest(from).socket];
      const arrival: (toes: number) => IAutoMovieVector3 =
        offsets[lowest(to).socket];
      spans.push({
        start: step.lifts,
        end: step.lands,
        read: (u: number): IWalkFootEnd => sample(u),
      });
      const sample: (u: number) => IWalkFootEnd = (u: number): IWalkFootEnd => {
        if (u === 0) return from;
        if (u === 1) return to;
        const sampled: IAutoMovieMotionHumanWalkFoot.IFoot = swing(u);
        const at: number = step.lifts + u * span;
        if (flexion !== undefined)
          return backwardSwing!(pelvis(at), sampled, u, undefined, 0, flexion);
        const { placement, toes }: IAutoMovieMotionHumanWalkFoot.IFoot = sampled;
        const { ankle, rotation }: IAutoMovieMotionHumanFoot.IPlacement = placement;
        const ranged: IAutoMovieQuaternion = range(hip(at), ankle, rotation);
        if (ranged === rotation) return { ankle, rotation, toes };
        // The shared swing raises the sole before leaving its spot and
        // finishes travel before touchdown. Keep that sole path when
        // limiting the ankle, and carry the exact stance poses at both ends.
        const weight: number = share(Math.min(u, 1 - u) / WALK_REACH_FADE);
        const turned: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(rotation, ranged)(weight);
        const placed: IWalkFootEnd = { ankle, rotation: turned, toes };
        const local: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
          departure(toes),
          arrival(toes),
        )(share(u));
        const correction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          AutoMovieEngineQuaternion.rotateVector(rotation, local),
          AutoMovieEngineQuaternion.rotateVector(turned, local),
        );
        if (clearanceAt !== undefined) {
          const shifted: IWalkFootEnd = {
            ...placed,
            ankle: {
              x: ankle.x + correction.x,
              y: ankle.y,
              z: ankle.z + correction.z,
            },
          };
          shifted.ankle.y += clearanceAt(placement, toes) - clearanceAt(shifted, toes);
          return shifted;
        }
        return {
          rotation: turned,
          toes,
          ankle: AutoMovieEngineVector3.add(ankle, {
            ...correction,
            y: lowest({ ankle, rotation, toes }).point.y - lowest(placed).point.y,
          }),
        };
      };
      footprint = step;
      time = step.lands;
    }
    onHeel(until, flat(footprint, time));
    return { ...bake(spans, start, lever), bearing };
  };
}
