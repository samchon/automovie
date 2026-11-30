import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, counter, object, person, scene }: typeof SceneBuild =
  SceneBuild;

/**
 * A world point a look goes to.
 *
 * @param x To the left of a person facing +Z.
 * @param y Height.
 * @param z Forward.
 * @returns The target.
 */
function point(x: number, y: number, z: number): SceneBuild.PointTarget {
  return {
    kind: "point",
    at: { x, y, z },
    frame: "world",
  };
}

/** The floor below the counter's edge where the right hand's mug lands. */
const FLOOR_RIGHT: SceneBuild.PointTarget = point(-0.2, 0, 0.3);

/** The floor below the counter's edge where the second mug lands. */
const FLOOR_LEFT: SceneBuild.PointTarget = point(0.2, 0, 0.3);

/** The chair's seat, where the hands bear and the seat comes to rest. */
const CHAIR_SEAT: SceneBuild.PropTarget = {
  kind: "prop",
  subject: "chair",
  point: "seat",
};

/**
 * Both hands bearing on the chair's seat.
 *
 * @param step Whether the hands are set down there anew.
 * @returns The two contacts.
 */
function handsOnSeat(step: boolean): IAutoMovieMotionHumanSupport.IContact[] {
  return (["leftHand", "rightHand"] as const).map(
    (part): IAutoMovieMotionHumanSupport.IContact => ({
      part,
      kind: "bear",
      target: CHAIR_SEAT,
      ...(step ? { step } : {}),
    }),
  );
}

/**
 * The pull test's pull instants, film seconds: a small demonstration pull, then
 * the test pull, each an impulse landing as the examiner's hands close on the
 * shoulders.
 */
const PULLS: readonly [number, number] = [3.6, 7.2];

/**
 * Contact and force studies: getting up from the floor by a chair, a sled push,
 * a prop slipping from the hand and the clinical pull test. Every record goes
 * through the same public chain and take worker as the gallery's other scenes.
 */
export const SCENES_INTERACTION: readonly IScene[] = [
  scene(
    {
      id: "up-from-the-floor",
      title: "Up from the floor",
      summary:
        "Someone on the floor after a fall gets onto hands and knees, puts both hands on a chair, brings one foot forward and pushes up onto the seat.",
      setting: "everyday",
      roles: { ath: "person who fell" },
      needs: [],
      view: "side",
    },
    "up-from-the-floor",
    [
      // NHS falls advice: check for injury, then crawl to a sturdy object
      // and use it to get up (Age UK; Washington DSHS "safely get up").
      person("ath", "m1", 0, 0, 0, [
        act("lieDown", { kind: "supine", hold: 2.5 }),
        act("support", {
          stances: [
            // Up from lying to sitting with the knees bent, the hands behind:
            // the knees cannot reach the floor under the hips from lying.
            {
              contacts: [
                { part: "seat", kind: "bear" },
                { part: "leftFoot", kind: "bear", step: true },
                { part: "rightFoot", kind: "bear", step: true },
                { part: "leftHand", kind: "bear", step: true },
                { part: "rightHand", kind: "bear", step: true },
              ],
              seconds: 1.5,
            },
            {
              contacts: [
                { part: "leftKnee", kind: "bear", step: true },
                { part: "rightKnee", kind: "bear", step: true },
                { part: "leftHand", kind: "bear", step: true },
                { part: "rightHand", kind: "bear", step: true },
              ],
              seconds: 2,
            },
            {
              contacts: [
                { part: "leftKnee", kind: "bear" },
                { part: "rightKnee", kind: "bear" },
                ...handsOnSeat(true),
              ],
              seconds: 1.5,
            },
            {
              contacts: [
                { part: "rightKnee", kind: "bear" },
                { part: "leftFoot", kind: "bear", step: true },
                ...handsOnSeat(false),
              ],
              seconds: 1.5,
            },
            {
              contacts: [
                { part: "seat", kind: "bear", target: CHAIR_SEAT },
                { part: "leftFoot", kind: "bear" },
                { part: "rightFoot", kind: "bear", step: true },
              ],
              seconds: 2,
            },
          ],
        }),
      ]),
    ],
    [
      {
        ...object("chair", "createSeat", "dining", 0, 0.95, 180),
        fixed: true,
      },
    ],
  ),
  scene(
    {
      id: "sled-push",
      title: "Sled push",
      summary:
        "An athlete leans into a loaded sled's low handles and drives it eight metres with short, powerful steps, then stands with hands on hips.",
      setting: "gym",
      roles: { ath: "athlete" },
      needs: [],
      view: "side",
    },
    "sled-push",
    [
      // A heavy push leans the body toward 45° from the floor, head to heel
      // in line, with short steps (Rep Fitness; PureGym).
      person("ath", "m1", 0, 0, 0, [
        act("pushPull", {
          prop: "sled",
          way: "push",
          left: "left",
          right: "right",
          load: "heavy",
          to: { x: 0, y: 0, z: 8.35 },
        }),
        act("handsOnHips", { hold: 2 }),
      ]),
    ],
    [object("sled", "createSled", undefined, 0, 0.35)],
  ),
  scene(
    {
      id: "letting-go",
      title: "Butterfingers",
      summary:
        "A guest's mug slips from her hand and she flinches; she takes the second one carefully, it slips too, and she covers her face.",
      setting: "everyday",
      roles: { gst: "guest" },
      needs: [],
    },
    "letting-go",
    [
      person("gst", "f1", 0, 0, 0, [
        act("pickUp", { prop: "mug", handle: "handle", hand: "right" }),
        act(
          "stand",
          { hold: 1 },
          {
            anchor: "mug-slip",
            over: [act("release", { prop: "mug", hand: "right" })],
          },
        ),
        // A mug falls the counter's 0.91 m in sqrt(2h/g) = 0.43 s.
        act(
          "startle",
          {},
          { sync: { of: "mug-slip", event: "start", offset: 0.5 } },
        ),
        act("look", { target: FLOOR_RIGHT, duration: 1.2 }),
        act("pickUp", { prop: "mug2", handle: "handle", hand: "left" }),
        act(
          "stand",
          { hold: 1 },
          { over: [act("release", { prop: "mug2", hand: "left" })] },
        ),
        act("look", { target: FLOOR_LEFT, duration: 1 }),
        act("facepalm"),
      ]),
    ],
    [
      ...counter("counter", "mug", "createDrinkware", "mug", 0, 0),
      object(
        "mug2",
        "createDrinkware",
        "mug",
        0.18,
        0.3,
        0,
        SceneBuild.COUNTER_TOP,
      ),
    ],
  ),
  scene(
    {
      id: "pull-test",
      title: "The pull test",
      summary:
        "An examiner behind a participant gives a small demonstration pull at the shoulders, then a brisk test pull, and the participant recovers with a step back.",
      setting: "gym",
      roles: { ex: "examiner", par: "participant" },
      needs: [],
      view: "side",
      bodySwap: false,
    },
    "pull-test",
    [
      // MDS-UPDRS 3.12: the participant stands erect, eyes open, feet
      // comfortably apart; the examiner stands behind and pulls briskly at
      // the shoulders, enough to need a step.
      person("par", "m1", 0, 0, 0, [
        act("stand", { hold: 0.5 }, { anchor: "pt-start" }),
        act(
          "perturb",
          {},
          { sync: { of: "pt-start", event: "start", offset: PULLS[0] } },
        ),
        act(
          "perturb",
          {},
          { sync: { of: "pt-start", event: "start", offset: PULLS[1] } },
        ),
        act("step", { direction: "forward", steps: 1 }),
      ]),
      // Far enough back that the forearms clear the participant's back as the
      // hands reach the shoulders.
      person("ex", "f1", 0, -0.62, 0, [
        act("gesture", { kind: "palmsUp" }),
        act(
          "touch",
          {
            target: at("par", "shoulderLeft"),
            other: at("par", "shoulderRight"),
            kind: "hold",
            effector: "palm",
            hold: 0.3,
          },
          { sync: { of: "pt-start", event: "start", offset: PULLS[0] - 0.4 } },
        ),
        act(
          "touch",
          {
            target: at("par", "shoulderLeft"),
            other: at("par", "shoulderRight"),
            kind: "hold",
            effector: "palm",
            hold: 0.3,
          },
          { sync: { of: "pt-start", event: "start", offset: PULLS[1] - 0.4 } },
        ),
        act("step", { direction: "back", steps: 1 }),
      ]),
    ],
    [],
    [],
    [
      {
        kind: "impulse",
        subject: "par",
        at: { type: "region", region: "upperBack" },
        seconds: PULLS[0],
        impulse: { x: 0, y: 0, z: -6 },
      },
      {
        kind: "impulse",
        subject: "par",
        at: { type: "region", region: "upperBack" },
        seconds: PULLS[1],
        impulse: { x: 0, y: 0, z: -24 },
      },
    ],
  ),
];
