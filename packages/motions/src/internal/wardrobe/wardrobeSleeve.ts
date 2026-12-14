import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWardrobe,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { fitWardrobeGrip } from "../apparel/hands/fitWardrobeGrip";
import { readWardrobeAffordance } from "../apparel/hands/readWardrobeAffordance";
import { wardrobeAffordanceFrame } from "../apparel/hands/wardrobeAffordanceFrame";
import { wardrobeFinding } from "../apparel/hands/wardrobeFinding";
import { wardrobeOpeningMidpoint } from "../apparel/hands/wardrobeOpeningMidpoint";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IWardrobeSleeve } from "./IWardrobeSleeve";
import type { SelectWardrobeSleeveRoll } from "./SelectWardrobeSleeveRoll";
import { CLEAR } from "./wardrobe-sleeve/CLEAR";

/**
 * Fit a real path down the named sleeve axis, leaving positive radial
 * clearance.
 */
export function wardrobeSleeve(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe>,
  reader: IAutoMovieMotionHumanPropReader,
  model: IAutoMovieRigidTransform,
  side: AutoMovieHumanSide,
  selectRoll?: SelectWardrobeSleeveRoll,
): IAutoMovieResult<IWardrobeSleeve, IAutoMovieMotionError, null> {
  const name: string = side + "Sleeve";
  const aperture = readWardrobeAffordance(
    reader.prop,
    name + "Opening",
    "aperture",
  );
  if (!aperture.success) return aperture;
  const opening = aperture.value;
  const placed: ReturnType<typeof AutoMovieCoreRigidTransform.prepareCompose> =
    AutoMovieCoreRigidTransform.prepareCompose(model);
  const midpoint = wardrobeOpeningMidpoint(opening);
  if (!midpoint.success) return midpoint;
  const middle: IAutoMovieRigidTransform = placed(midpoint.value);
  const outlet = readWardrobeAffordance(reader.prop, name + "Exit", "socket");
  if (!outlet.success) return outlet;
  const exit: IAutoMovieRigidTransform = placed(
    wardrobeAffordanceFrame(outlet.value),
  );
  const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    exit.position,
    middle.position,
  );
  const depth: number = AutoMovieCoreVector3.length(delta);
  const openingOut: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    middle.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const clearance: number = Math.max(
    2 * context.body.measure.upperArmRadius,
    0.55 * context.body.measure.hand,
  );
  if (
    depth <= 0 ||
    AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.scale(delta, -1 / depth),
      openingOut,
    ) <= 0.999 ||
    opening.width! < clearance ||
    opening.height! < clearance
  )
    return refuseHumanMotion(wardrobeFinding(
      "opening",
      opening.id,
      "the named sleeve has no clear aligned hand passage",
    ), context.entry.time, middle.position);
  const before: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    middle.position,
    AutoMovieCoreVector3.scale(openingOut, CLEAR),
  );
  const after: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    exit.position,
    AutoMovieCoreVector3.scale(openingOut, CLEAR),
  );
  const facing: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    model.rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  // A square sleeve leaves the hand's roll around the passage axis free.
  const fingers: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    openingOut,
    -1,
  );
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle(openingOut);
  const oriented: ReturnType<typeof prepareRotation> =
    prepareRotation(side);
  const rotations: IAutoMovieQuaternion[] = [
    0, 45, -45, 90, -90, 135, -135, 180,
  ].map(
    (angle: number): IAutoMovieQuaternion =>
      oriented({
        fingers,
        palm: AutoMovieCoreQuaternion.rotateVector(turn(angle), facing),
      }),
  );
  // One roll serves both ends: the hand keeps its turn about the sleeve's
  // axis while it passes down the sleeve, as the zipper's hand keeps its own
  // along the slider. Rolling between two separately chosen ends would turn
  // the wrist inside the sleeve and pull the hand off the axis between them.
  // Godot's Plane::intersects_segment uses the projected endpoint distances.
  // The outlet may sit slightly off the opening's normal within its fit limit.
  const crossing: number =
    AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(before, middle.position),
      openingOut,
    ) /
    AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(before, after),
      openingOut,
    );
  const fit: ReturnType<SelectWardrobeSleeveRoll> = selectRoll === undefined
    ? fitWardrobeGrip(
        context,
        side,
        before,
        after,
        rotations,
        "the hand cannot pass this sleeve within its posed reach",
      )
    : selectRoll(
        [
          before,
          AutoMovieCoreVector3.prepareLerp(before, after)(crossing),
          after,
        ],
        rotations,
      );
  if (!fit.success) return fit;
  const rotation: IAutoMovieQuaternion = fit.value;
  return {
    ...fit,
    value: {
      before: { position: before, rotation },
      after: { position: after, rotation },
      passage: AutoMovieCoreMotionSampling.prepareMinimumJerkTime()(crossing),
    },
  };
}
