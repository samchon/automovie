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
import type { IEnteringFrame } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import type { IPartnerOverlap } from "./prepare-human-kept-reach-admission/IPartnerOverlap";
import { preparePartnerOverlap } from "./prepare-human-kept-reach-admission/preparePartnerOverlap";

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
  const overlap: ReturnType<typeof preparePartnerOverlap> =
    preparePartnerOverlap(context.body, side, partner.body.tangle);
  // Only the moving arm changes between waypoint refinements. Share the
  // partner's grid stations for this admission alone. Stream the three
  // interior probes so a long hold does not retain four frames per step.
  const frames: Map<number, IEnteringFrame> = new Map();
  // Refinement can turn a previous station into an interior probe.
  function atProbe(time: number): IEnteringFrame {
    return frames.get(time) ?? partnerAt(time);
  }
  function atStation(time: number): IEnteringFrame {
    const known: IEnteringFrame | undefined = frames.get(time);
    if (known !== undefined) return known;
    const frame: IEnteringFrame = partnerAt(time);
    frames.set(time, frame);
    return frame;
  }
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
      const worst: IPartnerOverlap | undefined = overlap(
        time, observed.value, station ? atStation : atProbe,
      );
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
