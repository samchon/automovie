import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanArmTrajectoryGrid } from "../arm-trajectory/humanArmTrajectoryGrid";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IEnteringFrame } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import { prepareEnteringFrame } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringFrame";
import { prepareEnteringReadings } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringReadings";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { IPartnerOverlap } from "./prepare-human-kept-reach-admission/IPartnerOverlap";

/** Read the arm's actual displayed interpolant against both partners' probes. */
export function prepareHumanKeptReachAdmission(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  partner: IAutoMovieMotionHumanPerformerReader,
  partnerAt: (time: number) => IEnteringFrame,
): (
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  read: (t: number) => IAutoMovieResult<IAutoMovieMotionHumanPosture, IAutoMovieMotionError, null>,
) => IAutoMovieResult<IPartnerOverlap[], IAutoMovieMotionError, null> {
  type Admission = ReturnType<typeof prepareHumanKeptReachAdmission>;
  type Read = Parameters<Admission>[1];
  const own: typeof context.body.tangle = context.body.tangle;
  const other: typeof partner.body.tangle = partner.body.tangle;
  const shape: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(context.body);
  const bones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(context.body, context.body.colliders.bones);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(context.body);
  const entering: ReturnType<typeof prepareEnteringFrame> = prepareEnteringFrame(own);
  const arm: typeof own.arms[typeof side] = own.arms[side];
  function ownArm(index: number): boolean {
    return arm[Math.floor(index / other.parts.length)]!;
  }
  function intoArm(index: number): boolean {
    return arm[index % own.parts.length]!;
  }
  const forward: ReturnType<typeof prepareEnteringReadings> =
    prepareEnteringReadings(own, other, ownArm);
  const reverse: typeof forward = prepareEnteringReadings(other, own, intoArm);
  // Only the moving arm changes between waypoint refinements. Share the
  // partner's grid stations for this admission alone. Stream the three
  // interior probes so a long hold does not retain four frames per step.
  const frames: Map<number, IEnteringFrame> = new Map();
  return (span: IAutoMovieMotionHumanArmPlanned.ISpan, read: Read): ReturnType<Admission> => {
    const times: readonly number[] = humanArmTrajectoryGrid(span);
    const warnings: IAutoMovieMotionError[] = [];
    const failures: IPartnerOverlap[] = [];
    function check(
      time: number,
      station: boolean,
    ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
      const observed: ReturnType<Read> = read(time);
      if (observed.warnings !== undefined) warnings.push(...observed.warnings);
      if (!observed.success) return { ...observed, warnings };
      const mine: ReturnType<typeof entering> = entering(
        place(bones(shape(observed.value).pose)),
      );
      let theirs: IEnteringFrame | undefined = frames.get(time);
      if (theirs === undefined) {
        theirs = partnerAt(time);
        if (station) frames.set(time, theirs);
      }
      let worst: IPartnerOverlap | undefined;
      for (const from of ["performer", "partner"] as const) {
        const readings: ReturnType<typeof forward> = from === "performer"
          ? forward(mine, theirs)
          : reverse(theirs, mine);
        for (const { depth, pair, index } of readings)
          if (depth > (worst?.depth ?? AutoMovieCoreFilmTolerance.SELF))
            // Every reading beyond the skin allowance has a witness.
            worst = {
              time, depth, from, pair: pair!,
              partnerPart: from === "performer"
                ? index % other.parts.length
                : Math.floor(index / own.parts.length),
            };
      }
      if (worst !== undefined) failures.push(worst);
    }
    // Inspect the actual curve inside each solver interval as well as at its
    // ends. The regular swept pass still checks the whole path between poses.
    for (let i = 0; i + 1 < times.length; ++i) {
      const start: number = times[i]!;
      const width: number = times[i + 1]! - start;
      for (const share of [0, 0.25, 0.5, 0.75]) {
        const refused: ReturnType<typeof check> = check(start + share * width, share === 0);
        if (refused !== undefined) return refused;
      }
    }
    const refused: ReturnType<typeof check> = check(span.end, true);
    return refused ?? { success: true, value: failures, ...(warnings.length ? { warnings } : {}) };
  };
}
