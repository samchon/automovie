import { AutoMovieEngineVector3, AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionPlan, IAutoMovieVector3, IAutoMovieMotionHumanPosture, AutoMovieHumanSide, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../prepareLiveHumanLegGoal";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import { DEPTH } from "./DEPTH";
import { prepareAlong as aquaticPosturePrepareAlong } from "../../aquatic-support/aquatic-posture/prepareAlong";
import { AHEAD } from "./AHEAD";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";
import { markers as aquaticPostureMarkers } from "../../aquatic-support/aquatic-posture/markers";
import { midpoint as aquaticExitMidpoint } from "./midpoint";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";
import type { IResolvedFoot as IAquaticExitResolvedFoot } from "./IResolvedFoot";
import { plant as aquaticExitPlant } from "./plant";
import { PLANT } from "../aquatic-exit-2/PLANT";
import { DURATION } from "./DURATION";
import { LAND } from "./LAND";

/*
 * Stand up out of the shallows at the end of a swim, as a triathlete or an
 * open-water swimmer does: the legs swing down under the hips as buoyancy is
 * given up, both feet bear on the bottom (`footDown`), and the trunk rises over
 * them to a standing posture on the ground (`upright`). The bottom is the world
 * ground; the water surface is the authored plane. The ground plant holds from
 * `footDown` to the end, so a run can leave from it.
 */

/**
 * Plan the exit from the entered swim to standing in shallow water.
 */
export function plan(
  context: AquaticPostureContext,
  water: number,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry } = context;
  if (water <= 0 || water > DEPTH * body.measure.stature)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "water",
      value: water,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: DEPTH * body.measure.stature,
        unit: "m",
      },
      reason:
        "a swimmer stands up only where the bottom is within reach below the surface",
      fix: "exit where the water above the ground is shallower",
    });

  // Standing on the ground ahead of the entered root.
  const ground: IAutoMovieVector3 = aquaticPosturePrepareAlong(
    entry.posture,
  )(AHEAD * body.measure.stature, 0);
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry.posture);
  const exercise = prepareExerciseKeyFrom(body);
  const stand: IAutoMovieMotionHumanPosture = keyed(exercise({}, {}), ground);
  const crouch: IAutoMovieMotionHumanPosture = keyed(
    exercise(
      { pitch: 35, spine: [15, 0, 0], neck: -15 },
      { hip: 75, knee: 80, shoulder: 20, raise: 30, elbow: 40 },
    ),
    ground,
  );
  const down: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    entry.posture,
    crouch,
  );

  // The plants are under the crouch's feet at the standing key's ankle
  // height, so the feet reach the bottom from where the crouch has them,
  // and the trunk rises over them: the standing key stands on those feet,
  // its root moved across the ground by the crouch's feet's midpoint less
  // its own. Standing at the crouch's root instead, it put the hips 0.5 m
  // behind the plants, where the legs end 0.118 m above the ground for
  // every act after.
  const footing: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["leftFoot", "rightFoot"]);
  const feet: ReturnType<ReturnType<typeof aquaticPostureMarkers>> =
    footing(crouch);
  const behind: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    aquaticExitMidpoint(feet),
    aquaticExitMidpoint(footing(stand)),
  );
  const over: IAutoMovieMotionHumanPosture = aquaticPostureTranslate(
    stand,
    AutoMovieEngineVector3.add(stand.root, { ...behind, y: 0 }),
  );
  const up: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    crouch,
    over,
  );
  const upright: ReturnType<ReturnType<typeof aquaticPostureMarkers>> =
    footing(over);
  const plants: Record<AutoMovieHumanSide, IAquaticExitResolvedFoot> = {
    left: aquaticExitPlant(
      feet[AutoMovieEngineBoneIndex.leftFoot]!,
      upright[AutoMovieEngineBoneIndex.leftFoot]!,
    ),
    right: aquaticExitPlant(
      feet[AutoMovieEngineBoneIndex.rightFoot]!,
      upright[AutoMovieEngineBoneIndex.rightFoot]!,
    ),
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = (
    ["left", "right"] as const
  ).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
      part: `${side}Foot`,
      kind: "plant",
      start: PLANT,
      end: 1,
      support: { kind: "ground" },
    }),
  );
  const leftGoal = prepareHumanLegGoal(body, "left");
  const rightGoal = prepareHumanLegGoal(body, "right");
  const leftAnkle = AutoMovieEngineVector3.prepareLerp(
    plants.left.from,
    plants.left.ankle,
  );
  const rightAnkle = AutoMovieEngineVector3.prepareLerp(
    plants.right.from,
    plants.right.ankle,
  );
  return {
    end: DURATION,
    contacts,
    events: [
      { name: "lastStroke", time: 0 },
      { name: "footDown", time: PLANT * DURATION },
      { name: "upright", time: DURATION },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const u: number = Math.max(0, Math.min(1, t / DURATION));
      const shaped: IAutoMovieMotionHumanPosture =
        u < PLANT ? down(u / PLANT) : up((u - PLANT) / (1 - PLANT));
      if (u < PLANT - LAND) return shaped;

      // The feet settle from the crouch onto the bottom, then bear.
      const settle: number = Math.min(1, (u - PLANT + LAND) / LAND);
      const posture: IAutoMovieMotionHumanPosture = {
        ...shaped,
        limbs: { ...shaped.limbs },
      };
      posture.limbs.leftLeg = leftGoal(
        posture,
        {
          ankle: leftAnkle(settle),
          rotation: plants.left.rotation,
        },
        u >= PLANT,
      );
      posture.limbs.rightLeg = rightGoal(
        posture,
        {
          ankle: rightAnkle(settle),
          rotation: plants.right.rotation,
        },
        u >= PLANT,
      );
      return posture;
    },
  };
}
