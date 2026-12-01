import type {
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import { HumanArmMirror } from "./HumanArmMirror";

/*
 * A limb goal's mirror image: its points and its contact with their lateral
 * component negated (world, or local to the bone it is attached to, which a
 * median-plane mirror maps alike), its rotation mirrored, the bone it rides
 * and the colliders it keeps clear of or lies on taken to the other side. A
 * reference's clinical angles are a side's own, so the mirrored limb reads
 * them as they are.
 * Parameter goal: The goal.
 * Returns: Its mirror image.
 */
export function mirrorHumanLimbGoal(
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieHumanLimbGoal {
  // One reflector, so a segment the goal both clears and lies on keeps one
  // reflected shape list (`HumanArmMirror.IReflector`).
  const by: HumanArmMirror.IReflector = HumanArmMirror.reflector();
  return {
    ...goal,
    point: HumanArmMirror.flip(goal.point),
    bend: HumanArmMirror.flip(goal.bend),
    ...(goal.rotation === undefined
      ? {}
      : { rotation: HumanArmMirror.turn(goal.rotation) }),
    ...(goal.contact === undefined
      ? {}
      : { contact: HumanArmMirror.flip(goal.contact) }),
    ...(goal.limits === undefined
      ? {}
      : {
          limits: goal.limits.map(
            (
              limit: IAutoMovieHumanEffectorPointLimit,
            ): IAutoMovieHumanEffectorPointLimit => ({
              ...limit,
              contact: HumanArmMirror.flip(limit.contact),
            }),
          ),
        }),
    ...(goal.on === undefined
      ? {}
      : { on: HumanArmMirror.opposite(goal.on) }),
    ...(goal.clear === undefined
      ? {}
      : { clear: goal.clear.map(by.reflected) }),
    ...(goal.clearExternal === undefined
      ? {}
      : {
          clearExternal: goal.clearExternal.map(
            (
              external: NonNullable<
                IAutoMovieHumanLimbGoal["clearExternal"]
              >[number],
            ): NonNullable<
              IAutoMovieHumanLimbGoal["clearExternal"]
            >[number] => HumanArmMirror.pressed(by.framed(external)),
          ),
        }),
    ...(goal.rests === undefined
      ? {}
      : { rests: goal.rests.map(by.reflected) }),
    ...(goal.clearanceOn === undefined
      ? {}
      : {
          clearanceOn: {
            clear: goal.clearanceOn.clear.map(by.reflected),
            rests: goal.clearanceOn.rests.map(by.reflected),
          },
        }),
  };
}
