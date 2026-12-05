import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanRest,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One hand's rest goal on the performer's own body: the hand surface laid on
 * the place, its fingers turned along the place's frame where the place names
 * their direction. Frames are the own-body sites, segments and places of
 * `IAutoMovieMotionFrameTarget`, each with +Y the skin's outward normal; a laid
 * hand's fingers run along its goal frame's +Z, and the frames used here all
 * have +X toward the body's left.
 *
 * - `side`: no goal.
 * - `pocket`: the palm on the same side's front pocket region; the region's +Z
 *   runs down the thigh, so the fingers point down.
 * - `hip`: the palm on the side of the pelvis, raised from the hip region by
 *   half the hip-to-waist height, midway to the waist, fingers forward along
 *   the iliac crest (the right region's +X, the left's -X, the regions being
 *   mirrored), elbow out (akimbo).
 * - `crossed`: each palm on the front of the other upper arm, fingers round
 *   its outside, the right forearm over and in front of the left, at the
 *   place `AutoMovieMotionHumanBend.crossed` sets with both upper arms, stated on the chest so
 *   neither hand waits on the other arm.
 * - `claspedFront`: the named `clasp` place, the right palm on the back of the
 *   left hand.
 * - `claspedBehind`: parade rest; the back of the left hand on the lower back,
 *   fingers across toward the right, and the back of the right hand in the
 *   left palm, its fingers across toward the left.
 * - `behindHead`: the named `behindHead` place, fingers along its +Z, toward
 *   the midline and up, the fingertips meeting there.
 * - `chinRest`: the top of the fist under the chin; with both hands, the
 *   named `chinOnFists` place, the fists stacked.
 * - `elbowSupport`: the palm under the point of the other elbow, while that
 *   hand is at `chinRest`.
 * Parameter context: The action's context, whose body's measure places the
 * akimbo hand and whose quiet stance sets the crossed arms.
 * Parameter side: The hand.
 * Parameter place: The hand's place.
 * Parameter otherPlace: The other hand's place.
 * Parameter crossed: The crossed arms' places, set once for both hands; given
 * when the hands are crossed.
 * Returns: The goal, or nothing for a hand left at its side.
 */
export function restGoal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  place: IAutoMovieMotionHumanRest.Place,
  otherPlace: IAutoMovieMotionHumanRest.Place,
  crossed:
    | Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanBend.ICrossedArm>>
    | undefined,
): IAutoMovieMotionHumanEffectorGoal | undefined {
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const palm: IAutoMovieMotionHumanEffectorGoal["effector"] = {
    type: "hand",
    side,
    surface: "palm",
  };
  switch (place) {
    case "side":
      return undefined;
    case "pocket":
      return {
        effector: palm,
        target: { type: "site", site: `pocketFront${suffix}` },
      };
    case "hip":
      return {
        effector: palm,
        target: {
          type: "offset",
          of: { type: "site", site: `hip${suffix}` },
          transform: {
            position: {
              x: 0,
              y:
                (context.body.measure.waistHeight -
                  context.body.measure.hipHeight) /
                2,
              z: 0,
            },
            rotation: IDENTITY,
          },
          axes: "world",
        },
        align: "contact",
        // The two hip regions mirror each other, so the turn that points the
        // right fingers forward along the crest is the region's +X, the left's
        // its -X.
        offset: {
          position: ORIGIN,
          rotation: side === "right" ? TOWARD_X : TOWARD_MINUS_X,
        },
      };
    case "crossed":
      return {
        effector: palm,
        target: crossed![side].palm,
        align: "contact",
      };
    case "claspedFront":
      return {
        effector: palm,
        target: { type: "place", name: "clasp", side },
        align: "contact",
      };
    case "claspedBehind":
      return side === "left"
        ? {
            effector: { type: "hand", side, surface: "handBack" },
            target: { type: "site", site: "lowerBack" },
            offset: { position: ORIGIN, rotation: TOWARD_MINUS_X },
          }
        : {
            effector: { type: "hand", side, surface: "handBack" },
            target: { type: "site", site: "palmLeft" },
            offset: { position: ORIGIN, rotation: REVERSED },
          };
    case "behindHead":
      return {
        effector: palm,
        target: { type: "place", name: "behindHead", side },
        align: "contact",
      };
    case "chinRest":
      return {
        effector: { type: "hand", side, surface: "fist" },
        target:
          otherPlace === "chinRest"
            ? { type: "place", name: "chinOnFists", side }
            : { type: "site", site: "chin" },
        align: "contact",
      };
    case "elbowSupport":
      return {
        effector: palm,
        target: {
          type: "site",
          site: side === "left" ? "elbowRight" : "elbowLeft",
        },
        align: "contact",
      };
  }
}

/**
 * A quarter turn about a contact frame's outward normal (+Y), taking its +Z to
 * +X: laid on that frame, the fingers point along the frame's +X.
 */
const TOWARD_X: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

/**
 * A quarter turn about a contact frame's outward normal (+Y), taking its +Z to
 * -X: laid on that frame, the fingers point along the frame's -X.
 */
const TOWARD_MINUS_X: IAutoMovieQuaternion = {
  x: 0,
  y: -Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

/** A half turn on the skin, placing the fingers against the frame's +Z. */
const REVERSED: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };

/**
 * No turn.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * No offset.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
