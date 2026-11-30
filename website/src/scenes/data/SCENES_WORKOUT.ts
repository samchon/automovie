import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, object, person, scene, to }: typeof SceneBuild = SceneBuild;

/**
 * Leg day's plyo box, its footprint centred on (`x`, `z`): placed with these
 * dimensions, and the box jump lands on the top at the same height, so the
 * feet meet the solid the visitor sees.
 */
const BOX: { x: number; z: number; height: number; side: number } = {
  x: 0.8,
  z: 0.8,
  height: 0.508,
  side: 0.61,
};

/**
 * A dumbbell's handle above a flat bench's seat, metres: the seat's 0.44 m
 * and the head's radius. A 10 kg fixed dumbbell's two steel heads are each a
 * cylinder `SQUAT` (0.8) of its radius thick at 7850 kg/m3, so 5 kg gives a
 * radius of (5 / (7850 * 0.8 * pi))^(1/3), 0.063 m.
 */
const DUMBBELL_ON_BENCH: number = 0.44 + 0.063;

/**
 * A barbell's middle above the floor, metres: half a 0.45 m bumper plate,
 * the standard competition disc the bar rests on.
 */
const BAR_ON_FLOOR: number = 0.225;

/**
 * A member's station at the dumbbell corner: a flat bench at the right hand
 * with a 10 kg dumbbell lying across it, its grip toward the member.
 *
 * @param member The member's id.
 * @param x The member's floor point, metres.
 * @returns The bench and the dumbbell.
 */
function dumbbellStation(member: string, x: number): ReturnType<typeof object>[] {
  return [
    {
      ...object(`${member}-bench`, "createBench", "flat", x - 0.36, 0.75, 0, 0, {
        height: 0.44,
      }),
      fixed: true,
    },
    object(
      `${member}-dumbbell`,
      "createDumbbell",
      "fixed",
      x - 0.36,
      0.25,
      0,
      DUMBBELL_ON_BENCH,
      { mass: 10 },
    ),
  ];
}

/**
 * Take a dumbbell off the station's bench in the right hand.
 *
 * @param member The member's id.
 * @returns The pick up, which lowers the body to the bench and stands it up.
 */
function takeDumbbell(member: string): SceneBuild.Action[] {
  return [
    act("pickUp", { prop: `${member}-dumbbell`, handle: "grip", lift: 0.12 }),
  ];
}

/**
 * Take a barbell off the floor: the right hand grasps it and lifts it clear,
 * and the workout's `load` then lays the left hand on its other handle.
 *
 * @param bar The barbell's id.
 * @returns The pick up.
 */
function takeBar(bar: string): SceneBuild.Action[] {
  return [act("pickUp", { prop: bar, handle: "gripRight", lift: 0.1 })];
}

/** A barbell held in both hands, the right on its right handle. */
function barLoad(bar: string): { prop: string; hand: "right"; other: string; handle: string } {
  return { prop: bar, hand: "right", other: "gripLeft", handle: "gripRight" };
}

/** The gym scenes of the lexicon's gym, workout and carry rows: free weights, barbell lifts, legs, push-ups, the mat, the bar, cardio, a sled and a cool-down. */
export const SCENES_WORKOUT: readonly IScene[] = [
  scene(
    {
      id: "dumbbell-corner",
      title: "Dumbbell corner",
      summary:
        "Three members each take a dumbbell from a bench: one-arm curls and overhead extensions, lateral and front raises, shrugs and one-arm rows.",
      setting: "gym",
      roles: { ann: "member", bud: "member", cid: "member" },
      needs: [],
    },
    "dumbbell-corner",
    [
      person("ann", "f1", -1.8, 0, 0, [
        ...takeDumbbell("ann"),
        act("curl", { count: 3, load: { prop: "ann-dumbbell" } }),
        act("tricepsExtension", { count: 2, load: { prop: "ann-dumbbell" } }),
      ]),
      person("bud", "m1", 0, 0, 0, [
        ...takeDumbbell("bud"),
        act("lateralRaise", { count: 2, load: { prop: "bud-dumbbell" } }),
        act("frontRaise", { count: 2, load: { prop: "bud-dumbbell" } }),
      ]),
      person("cid", "m2", 1.8, 0, 0, [
        ...takeDumbbell("cid"),
        act("shrug", { count: 3, load: { prop: "cid-dumbbell" } }),
        act("bentOverRow", { count: 3, load: { prop: "cid-dumbbell" } }),
      ]),
    ],
    [
      ...dumbbellStation("ann", -1.8),
      ...dumbbellStation("bud", 0),
      ...dumbbellStation("cid", 1.8),
    ],
  ),
  scene(
    {
      id: "barbell-platform",
      title: "Weightlifting platform",
      summary:
        "Two weightlifters snatch in turn: each pulls the bar from the platform in one movement to arm's length overhead and stands up with it.",
      setting: "gym",
      roles: { fox: "weightlifter", eva: "weightlifter" },
      needs: [],
      skill: "elite",
      view: "side",
    },
    "barbell-platform",
    [
      person("fox", "m1", -1.2, 0, 0, [
        ...takeBar("fox-bar"),
        act("snatch", { count: 1, load: barLoad("fox-bar") }),
      ]),
      person("eva", "f1", 1.2, 0, 0, [
        act("stand", { hold: 1.5 }),
        ...takeBar("eva-bar"),
        // The clean's load misses its second handle (G-S2-78) and the jerk
        // has no row (G-S2-72), so both lifters snatch until they land.
        act("snatch", { count: 1, load: barLoad("eva-bar") }),
      ]),
    ],
    [
      object("fox-bar", "createBarbell", "mens", -1.2, 0.3, 0, BAR_ON_FLOOR),
      object("eva-bar", "createBarbell", "mens", 1.2, 0.3, 0, BAR_ON_FLOOR),
    ],
  ),
  scene(
    {
      id: "leg-day",
      title: "Leg day",
      summary:
        "Four people train legs: split squats and a wall sit, calf raises and squats, step-ups and a box jump, hip thrusts and lunges.",
      setting: "gym",
      roles: { hap: "member", ike: "member", jem: "member", kai: "member" },
      needs: [],
    },
    "leg-day",
    [
      person("hap", "m1", -2.4, 0, 0, [
        act("splitSquat", { count: 2 }),
        act("wallSit", { hold: 3, on: { prop: "wall", affordance: "face" } }),
      ]),
      person("ike", "f2", -0.8, 0, 0, [
        act("calfRaise", { count: 3 }),
        act("squats", { count: 3 }),
      ]),
      person("jem", "m2", 0.8, 0, 0, [
        act("stepUp", {
          count: 3,
          on: { prop: "box", affordance: "surface" },
        }),
        act("stand", { hold: 0.3 }),
        act("boxJump", {
          to: { x: BOX.x, y: BOX.height, z: BOX.z },
          on: "box",
        }),
      ]),
      person("kai", "f1", 2.4, 0, 0, [
        act("hipThrust", {
          count: 2,
          on: { prop: "bench", affordance: "edge" },
        }),
        act("lunges", {
          count: 2,
          tempo: {
            eccentricSeconds: 1.5,
            bottomPauseSeconds: 0,
            concentricSeconds: 1,
          },
        }),
      ]),
    ],
    [
      object("box", "createPlyoBox", "wood", BOX.x, BOX.z, 0, 0, {
        height: BOX.height,
        width: BOX.side,
        depth: BOX.side,
      }),
      object("bench", "createBench", "flat", 2.4, -0.6, 270),
      object("wall", "createWall", "full", -2.4, -0.6),
    ],
  ),
  scene(
    {
      id: "push-up-ladder",
      title: "Body-weight circuit",
      summary:
        "Four people train with body weight: push-up variations, a pike push-up and a plank, and burpees.",
      setting: "gym",
      roles: { lia: "member", mo: "member", nat: "member", oz: "member" },
      needs: [],
      view: "side",
    },
    "push-up-ladder",
    [
      person("lia", "f1", -2.4, 0, 0, [
        act("pushUp", { count: 2 }),
        act("widePushUp", { count: 1 }),
      ]),
      person("mo", "m1", -0.8, 0, 0, [
        act("inclinePushUp", {
          count: 2,
          on: { prop: "bench", affordance: "surface" },
        }),
        act("declinePushUp", {
          count: 1,
          on: { prop: "bench", affordance: "surface" },
        }),
      ]),
      person("nat", "f2", 0.8, 0, 0, [
        act("pikePushUp", { count: 1 }),
        act("plank", { hold: 3 }),
      ]),
      person("oz", "m2", 2.4, 0, 0, [act("burpee", { count: 3 })]),
    ],
    [object("bench", "createBench", "flat", -0.8, 1.1, 90)],
  ),
  scene(
    {
      id: "mat-work",
      title: "Mat work",
      summary:
        "Three people work the floor: sit-ups and leg raises, bicycle crunches, a bear crawl and an inchworm.",
      setting: "gym",
      roles: { pam: "member", quin: "member", rio: "member" },
      needs: [],
    },
    "mat-work",
    [
      person("pam", "f1", -1.5, 0, 0, [
        act("sitUp", { count: 2, manner: { pace: 1.1 } }),
        act("lyingLegRaise", { count: 2, manner: { pace: 1.1 } }),
      ]),
      person("quin", "m1", 0, 0, 0, [act("bicycleCrunch", { count: 4 })]),
      person("rio", "m2", 1.5, -1, 0, [
        act("bearCrawl", { count: 2 }),
        act("inchworm", { count: 1 }),
      ]),
    ],
  ),
  scene(
    {
      id: "bar-work",
      title: "Bar work",
      summary:
        "Two people at the pull-up bars: a dead hang and chin-ups, hanging knee raises and swings.",
      setting: "gym",
      roles: { sol: "member", tai: "member" },
      needs: [],
      view: "side",
    },
    "bar-work",
    [
      person("sol", "m1", -0.8, 0, 0, [
        act("deadHang", { hold: 1.5, on: { prop: "barS", affordance: "bar" } }),
        act("chinUp", { count: 3, on: { prop: "barS", affordance: "bar" } }),
      ]),
      person("tai", "f1", 0.8, 0, 0, [
        act("kneeRaise", {
          count: 4,
          on: { prop: "barT", affordance: "bar" },
          manner: { pace: 1.05 },
        }),
        act("barSwing", {
          count: 2,
          on: { prop: "barT", affordance: "bar" },
          manner: { pace: 1.05 },
        }),
      ]),
    ],
    [
      object("barS", "createPullUpBar", "gym", -0.8, 0),
      object("barT", "createPullUpBar", "gym", 0.8, 0),
    ],
  ),
  scene(
    {
      id: "cardio-corner",
      title: "Cardio corner",
      summary:
        "Three people do cardio: strokes on a rowing machine, a skipping rope's basic bounce and a stationary bike.",
      setting: "gym",
      roles: { uli: "member", val: "member", wil: "member" },
      needs: [],
    },
    "cardio-corner",
    [
      person("uli", "m1", -2.4, 0, 0, [
        act("rowing", {
          count: 6,
          on: { prop: "rower", affordance: "seat" },
        }),
      ]),
      // A basic bounce at two turns a second: a period of 0.5 s with the
      // feet off the floor for 0.15 s of it, a low hop.
      person("val", "f2", -0.4, 0, 0, [
        act("ropeSkip", { periodSeconds: 0.5, flightSeconds: 0.15 }),
        act("ropeSkip", { periodSeconds: 0.5, flightSeconds: 0.15 }),
        act("ropeSkip", { periodSeconds: 0.5, flightSeconds: 0.15 }),
        act("ropeSkip", { periodSeconds: 0.5, flightSeconds: 0.15 }),
        act("ropeSkip", { periodSeconds: 0.5, flightSeconds: 0.15 }),
        act("ropeSkip", { periodSeconds: 0.5, flightSeconds: 0.15 }),
        act("ropeSkip", { periodSeconds: 0.5, flightSeconds: 0.15 }),
        act("ropeSkip", { periodSeconds: 0.5, flightSeconds: 0.15 }),
      ]),
      person("wil", "f1", 1.6, 0, 0, [
        act("cycling", {
          count: 8,
          on: { prop: "bike", affordance: "saddle" },
        }),
      ]),
    ],
    [
      object("rower", "createRowingMachine", undefined, -2.4, 0.9),
      object("bike", "createExerciseBike", undefined, 1.6, 0.9),
    ],
  ),
  scene(
    {
      id: "sled-and-carry",
      title: "Sled and carry",
      summary:
        "One athlete leans into a sled and drives it up the lane; another walks a farmer's carry up and back.",
      setting: "gym",
      roles: { yul: "athlete", zed: "athlete" },
      needs: [],
      view: "side",
    },
    "sled-and-carry",
    [
      person("yul", "m2", -1, -2.2, 0, [
        act("sledPush", { sled: "sled", to: to(-1, 1.8) }),
        act("walk", { to: to(-1, -1.6) }),
        act("handsOnHips", { hold: 1 }),
      ]),
      // The carry is walked without the bells until a held pair can ride
      // the walk (#3528, as farmers-carry shows).
      person("zed", "f1", 1, -2, 0, [
        act("farmersWalk", { to: to(1, 2) }),
        act("farmersWalk", { to: to(1, -2) }),
      ]),
    ],
    [object("sled", "createSled", undefined, -1, -1.85)],
  ),
  scene(
    {
      id: "farmers-carry",
      title: "Farmer's carry",
      summary:
        "An athlete takes a kettlebell off the floor in each hand and carries them down the lane, the arms hanging still.",
      setting: "gym",
      roles: { ari: "athlete" },
      needs: [],
      refusedUntil: 3528,
      view: "side",
    },
    "farmers-carry",
    [
      person("ari", "f1", 0, -2, 0, [
        act("pickUp", { prop: "bellL", handle: "grip", hand: "left" }),
        act("pickUp", { prop: "bellR", handle: "grip", hand: "right" }),
        act(
          "farmersWalk",
          { to: to(0, 2) },
          {
            over: [
              act("farmersHold", {
                left: "bellL",
                right: "bellR",
                duration: 3,
              }),
            ],
          },
        ),
      ]),
    ],
    [
      object("bellL", "createKettlebell", "competition", 0.25, -1.7),
      object("bellR", "createKettlebell", "competition", -0.25, -1.7),
    ],
  ),
  scene(
    {
      id: "cool-down",
      title: "Cool-down",
      summary:
        "Four people cool down with a child's pose and rest, a sun salutation and triangle, and seated and standing stretches, the holds shortened for the film.",
      setting: "gym",
      roles: { ama: "member", bex: "member", cas: "member", dov: "member" },
      needs: [],
    },
    "cool-down",
    [
      person("ama", "f1", -3.6, 0, 0, [
        act("kneel", { kind: "sitBack", hold: 2.5 }),
        act("lieDown", { kind: "supine", hold: 2 }),
      ]),
      person("bex", "m1", -1.2, 0, 0, [
        act("sunSalutation"),
        act("triangle", { hold: 2 }),
      ]),
      person("cas", "f2", 1.2, 0, 0, [
        act("quadStretch", { hold: 1.5 }),
        act("neckStretch", { hold: 1 }),
        act("chestStretch", { hold: 1 }),
        act("lungeTwist", { count: 2 }),
      ]),
      person("dov", "m2", 3.6, 0, 0, [
        act("seatedFold", { hold: 2, manner: { pace: 1.15 } }),
        act("hurdlerStretch", { hold: 2, manner: { pace: 1.15 } }),
      ]),
    ],
  ),
  scene(
    {
      id: "partner-stretch",
      title: "Partner stretch",
      summary:
        "A contract-relax hamstring stretch: one lies on the back with the right leg raised straight, and the partner comes in and holds the raised calf through the contraction and the stretch.",
      setting: "gym",
      roles: { fly: "stretched", gia: "partner" },
      needs: [],
      refusedUntil: 3528,
    },
    "partner-stretch",
    [
      person("fly", "m2", 0, 0, 0, [
        act("pnfHamstring", {}, { anchor: "pnf" }),
      ]),
      person("gia", "f1", 0, 1.3, 180, [
        act(
          "approach",
          { target: at("fly", "calfRight"), at: 0.05 },
          // The helper comes once the leg is raised: the stretch's hold
          // begins at its first reachEnd, the leg at the hip's 80 degrees.
          { sync: { of: "pnf", event: "reachEnd1" } },
        ),
        act("touch", {
          target: at("fly", "calfRight"),
          kind: "hold",
          hold: 12,
        }),
      ]),
    ],
  ),
];
