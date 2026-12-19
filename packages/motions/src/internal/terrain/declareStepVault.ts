import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanCrossingVault,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { STOOD_POSTURE } from "../base/STOOD_POSTURE";

/**
 * Declare the supports of a step vault over a level top.
 *
 * The palm plants before the opposite foot bears on the top. The free foot
 * passes between them, and the stepping foot follows to the exit before the
 * hand lets go, as London Parkour teaches the vault.
 *
 * The palm bears 37 % and the foot 73 % of the way over the top, each 0.42 chest
 * breadths from the middle. The feet land 1.2 foot lengths beyond it. All are
 * provisional.
 *
 * @see https://londonparkour.com/tutorials/ground-step-vaults/
 * @see https://londonparkour.com/tutorials/step-vault-02/
 */
export function declareStepVault(
  props: IAutoMovieMotionHumanCrossingVault,
): IAutoMovieMotionHumanPartSupport<StepVaultInstant> | IAutoMovieMotionHumanPartSided<StepVaultInstant> {
  if (props.hand !== undefined) return declareStepVaultSide(props, props.hand);
  return {
    type: "sided",
    by: ACROSS_DOMINANT_HAND,
    left: declareStepVaultSide(props, "left"),
    right: declareStepVaultSide(props, "right"),
  };
}

type StepVaultInstant = "start" | "palmBearing" | "stepBearing" | "throughLanded" | "end";

/** The rule an unnamed bearing hand takes: the one across from the dominant hand. */
const ACROSS_DOMINANT_HAND: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "hand", other: true };

function declareStepVaultSide(
  props: IAutoMovieMotionHumanCrossingVault,
  through: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartSupport<StepVaultInstant> {
  const step: AutoMovieHumanSide = through === "left" ? "right" : "left";

  /** A place along the top's depth. */
  function top(share: number): IAutoMovieMotionFrameTargetSurfacePatch {
    return {
      type: "surfacePatch",
      of: { type: "site", entity: props.over.prop, site: props.over.point },
      placement: { type: "depth", from: { type: "root" }, share },
    };
  }

  /** A place on the top, to one side of its middle and facing the crossing. */
  function bearing(
    side: AutoMovieHumanSide,
    share: number,
  ): IAutoMovieMotionFrameTargetProportional {
    return {
      type: "proportional",
      of: top(share),
      axes: "heading",
      toward: top(1),
      x: { shares: { chestBreadth: side === "left" ? 0.42 : -0.42 } },
    };
  }

  /** A foot's place on the floor beyond the top. */
  function exit(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionFrameTargetProportional {
    return {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
      z: { from: top(1), shares: { footLength: 1.2 } },
    };
  }

  return {
    type: "support",
    props: {
      contacts: [
        { effector: { type: "foot", side: through }, end: "stepBearing" },
        { effector: { type: "foot", side: step }, end: "palmBearing" },
        {
          effector: { type: "hand", side: through },
          target: bearing(through, 0.37),
          start: "palmBearing",
          end: "end",
        },
        {
          effector: { type: "foot", side: step },
          target: bearing(step, 0.73),
          start: "stepBearing",
          end: "throughLanded",
        },
        {
          effector: { type: "foot", side: through },
          target: exit(through),
          start: "throughLanded",
        },
        {
          effector: { type: "foot", side: step },
          target: exit(step),
          start: "end",
        },
      ],
      keys: [{ time: "end", posture: STOOD_POSTURE }],
      ends: "standing",
    },
  };
}
