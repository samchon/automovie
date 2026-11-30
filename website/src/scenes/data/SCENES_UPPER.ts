import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

/**
 * A world point, as a look's, a point's or a touch's target.
 *
 * @param x To the left of a person facing +Z.
 * @param y Height.
 * @param z Forward.
 * @param normal The point's outward normal, when the target needs one.
 * @returns The target.
 */
function point(
  x: number,
  y: number,
  z: number,
  normal?: IAutoMovieVector3,
): SceneBuild.PointTarget {
  return {
    kind: "point",
    at: { x, y, z },
    frame: "world",
    ...(normal === undefined ? {} : { normal }),
  };
}

/** The bench top's upward normal. */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * The notice board's face, ahead and to the speaker's left, its normal turned
 * back toward him.
 */
const SIGN: SceneBuild.PointTarget = point(1.1, 1.5, 1.6, {
  x: -0.57,
  y: 0,
  z: -0.82,
});

/** Where the saw cuts, just behind the bench's front edge. */
const CUT: SceneBuild.PointTarget = point(-0.1, SceneBuild.COUNTER_TOP, 0.4);

/** The nail the carpenter drives, on the bench top ahead of the right hand. */
const NAIL: SceneBuild.PointTarget = point(-0.1, SceneBuild.COUNTER_TOP, 0.4);

/**
 * The upper-body lexicon families in four everyday sequences: a speaker's
 * explanation, a cut sawn at a bench, a hat chosen and worn, and a nail
 * driven with a held hammer. Open targets are finite world points, and prop
 * rows follow the pick-up that establishes their hold.
 */
export const SCENES_UPPER: readonly IScene[] = [
  scene(
    {
      id: "upper-explanation",
      title: "A short explanation",
      summary:
        "A speaker greets the room, offers an idea on open palms, looks to the notice board and points at it, counts three points off on his fingers, checks for agreement with a nod and closes with a thumbs up.",
      setting: "everyday",
      roles: { sam: "speaker" },
      needs: [],
    },
    "upper-explanation",
    // McNeill's gesture types in an explanation: an emblem greeting, a
    // metaphoric offer on open palms, a one-handed deictic point with the
    // gaze leading it, and a count on the fingers. The beats and iconic
    // shaping that would follow wait on rows of their own (S3-G12).
    [
      person("sam", "m1", 0, 0, 0, [
        act("gestureWave", { count: 2 }),
        act("gesturePalmsUp", { hold: 0.3 }),
        act("look", { target: SIGN, duration: 0.5 }),
        act("pointAt", { target: SIGN, hand: "left" }),
        act("look", { target: point(0, 1.6, 2.5), duration: 0.5 }),
        act("countOne"),
        act("countTwo"),
        act("countThree"),
        act("gestureNod", { count: 2 }),
        act("thumbsUp"),
        act("restSide", { hold: 0.8 }),
      ]),
    ],
    [object("board", "createBoard", "noticeBoard", 1.1, 1.6, 214)],
  ),
  scene(
    {
      id: "upper-saw",
      title: "Sawing at the bench",
      summary:
        "A carpenter takes up a hand saw, sights the cut, saws across the work in steady strokes, then lays the saw down and checks the cut.",
      setting: "work",
      roles: { lee: "carpenter" },
      needs: [],
    },
    "upper-saw",
    // The stroke is `toolSaw`'s, which waits on the full-blade stroke at the
    // trade's rate and a stated crosscut angle (S3-G8). The free hand holding
    // the work down beside the cut (Art of Manliness, "Toolmanship") waits on
    // the tool law yielding the free arm (S3-G5).
    [
      person("lee", "f1", 0, 0.12, 0, [
        act("pickUp", {
          prop: "saw",
          handle: "grip",
          hand: "right",
          use: { tip: "face", line: "forearm" },
        }),
        act("look", { target: CUT, duration: 0.6 }),
        act("toolSaw", { prop: "saw", hand: "right", on: CUT, count: 8 }),
        act("look", { target: CUT, duration: 0.8 }),
        act("putDown", {
          prop: "saw",
          to: { x: -0.18, y: SceneBuild.COUNTER_TOP, z: 0.42 },
        }),
        act("gestureRubHands"),
      ]),
    ],
    [
      object("bench", "createTable", "counter", 0, 0.65, 180),

      // The saw's +Y working line lies forward on the bench.
      {
        ...object(
          "saw",
          "createHandSaw",
          undefined,
          -0.18,
          0.42,
          0,
          SceneBuild.COUNTER_TOP,
        ),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    ],
  ),
  scene(
    {
      id: "upper-hat",
      title: "Choosing a hat",
      summary:
        "A guest studies a hat, puts it on, turns her head each way in a standing mirror and gives a victory sign.",
      setting: "everyday",
      roles: { tai: "guest" },
      needs: [],
    },
    "upper-hat",
    [
      person("tai", "f2", 0, 0, 0, [
        act("look", { target: point(0.18, 1, 0.3), duration: 1 }),
        act("chinOnFist", { hand: "right" }),
        act("pickUp", {
          prop: "hat",
          handle: "hold",
          hand: "left",
          use: {
            tip: "wear",
            line: "worn",
            at: { region: "crown" },
            round: true,
          },
        }),
        act("dressHat", { prop: "hat", hand: "left" }),

        // She checks the hat in the mirror ahead: face on, then each profile.
        act("look", { target: point(0, 1.6, 1.3), duration: 1 }),
        act("look", { target: point(0.3, 1.6, 1.3), duration: 0.7 }),
        act("look", { target: point(-0.3, 1.6, 1.3), duration: 0.7 }),
        act("look", { target: point(0, 1.6, 1.3), duration: 0.5 }),
        act("handOnHip", { hand: "left" }),
        act("gestureChinLift"),
        act("gestureBow", { depth: 20 }),
        act("victorySign"),
        act("gestureNod", { count: 1 }),
        act("restSide", { hold: 0.8 }),
      ]),
    ],
    [
      // Keep the existing dressing scene's left-hand counter and hat placement.
      object("counter", "createTable", "counter", 0.6, 0.53, 180),
      object("mirror", "createMirror", "cheval", 0, 1.3, 180),
      object(
        "hat",
        "createHat",
        undefined,
        0.18,
        0.3,
        0,
        SceneBuild.COUNTER_TOP,
      ),
    ],
  ),
  scene(
    {
      id: "upper-hammer",
      title: "Driving a nail",
      summary:
        "A carpenter sets a nail with two light taps, drives it home in five blows, feels the head and lays the hammer down.",
      setting: "work",
      roles: { pat: "carpenter" },
      needs: [],
    },
    "upper-hammer",
    [
      person("pat", "f1", 0, 0.12, 0, [
        act("pickUp", {
          prop: "hammer",
          handle: "grip",
          hand: "right",
          use: { tip: "face", line: "square" },
        }),
        // Set the nail with light taps until it stands on its own, then drive
        // it with several moderate blows rather than a few hard ones (Bob
        // Vila; University of Hawaii OER, "Hammers"). The off hand's pinch on
        // the nail and its brace on the board, and the wrist taps against the
        // elbow-driven blows, wait on S3-G7 and S3-G5.
        act("toolHammer", {
          prop: "hammer",
          hand: "right",
          on: NAIL,
          count: 2,
        }),
        act("look", { target: NAIL, duration: 0.5 }),
        act("toolHammer", { prop: "hammer", hand: "right", on: NAIL, count: 5 }),
        act("look", { target: NAIL, duration: 0.8 }),
        act("rubOn", {
          target: point(-0.1, SceneBuild.COUNTER_TOP, 0.4, UP),
          hand: "left",
        }),
        act("putDown", {
          prop: "hammer",
          to: { x: -0.18, y: SceneBuild.COUNTER_TOP, z: 0.42 },
        }),
        act("gestureRubHands"),
      ]),
    ],
    [
      object("bench", "createTable", "counter", 0, 0.65, 180),

      // The hammer's +Y working line lies forward on the bench.
      {
        ...object(
          "hammer",
          "createHammer",
          undefined,
          -0.18,
          0.42,
          0,
          SceneBuild.COUNTER_TOP,
        ),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    ],
  ),
];
