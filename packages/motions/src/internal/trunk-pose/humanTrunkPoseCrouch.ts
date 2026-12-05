import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import type { IHumanTrunkPoseCrouch } from "./IHumanTrunkPoseCrouch";
import type { IHumanTrunkPoseCrouchFit } from "./IHumanTrunkPoseCrouchFit";
import { prepareHumanTrunkPoseCrouch } from "./prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkPoseCrouched } from "./prepareHumanTrunkPoseCrouched";
import { fromClock as humanPhysicsFromClock } from "../law/human-physics/fromClock";
import { unsupported as humanPhysicsUnsupported } from "../law/human-physics/unsupported";
import { prepareWeightAt } from "../law/human-physics/prepareWeightAt";

/**
 * A crouch: the hips sink and the trunk inclines forward over them (`sunk`),
 * the hips moved so the centre of mass stays over the feet where they bear,
 * back over flat feet and forward over a forefoot whose heel the ankle's
 * range lifts, and the body stands again (a duck, the dip before a jump, a
 * load taken into the legs). The crouch plants its legs itself on the feet
 * the standing posture shows (`footing`, `planted`), so the knees bend under
 * the sinking hips whatever the action before it left: a stance with leg
 * goals, or an exercise whose legs are joint angles alone, under which a root
 * lowered without goals would carry straight legs through the floor.
 * Parameter props: The body, the standing posture, the windows, the depth, the
 * pitch and the legs planted.
 * Returns: The primitive, on the root, the trunk and the planted legs.
 * When the depth or the pitch is negative.
 */
export function humanTrunkPoseCrouch(
  props: IHumanTrunkPoseCrouch,
  window: IAutoMovieMotionHumanBalance.Window = humanPhysicsFromClock(
    props,
    { balance: { by: "hips" } },
    0,
    props.clock,
  ),
): IAutoMovieMotionHumanPrimitive {
  if (window?.by === "trunk")
    humanPhysicsUnsupported(
      window.by,
      "the crouch prescribes the trunk pitch and moves the hips under it",
    );
  const fit: IHumanTrunkPoseCrouchFit = prepareHumanTrunkPoseCrouch(
    props,
    window,
  );
  const crouched: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    weight?: number,
  ) => IAutoMovieMotionHumanPosture = prepareHumanTrunkPoseCrouched(fit);
  const weightAt: (t: number) => number = prepareWeightAt(window);
  const envelope: (t: number) => number = props.clock.envelope(
    props.rise,
    props.fall,
  );
  const legs: readonly AutoMovieHumanSide[] = props.legs ?? ["left", "right"];
  return {
    channels: [
      "root",
      "trunk",
      ...legs.map((side: AutoMovieHumanSide): LegChannel => `${side}Leg`),
    ],
    start: props.clock.time(props.rise[0]),
    end: props.clock.time(props.fall[1]),
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture =>
      crouched(posture, envelope(t), weightAt(t)),
  };
}

/**
 * The leg channels a crouch may plant.
 */
type LegChannel = "leftLeg" | "rightLeg";
