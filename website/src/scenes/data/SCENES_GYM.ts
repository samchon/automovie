import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;

/**
 * The squat rack's bar rest above the floor, metres: about the height of the
 * lifter's mid-chest, where a bar is taken out of the hooks.
 */
const RACK_REST: number = 1.3;

/**
 * Where a rack's `rest` lies behind its own origin, metres: the hook's middle,
 * half the upright's 0.06 m and the hook's 0.08 m (`AutoMovieArchetypeRack`).
 */
const RACK_HOOK: number = (0.06 + 0.08) / 2;

/** A barbell's middle above the floor: half a 0.45 m bumper plate. */
const BAR_ON_FLOOR: number = 0.225;

/** A barbell held in both hands, the right on its right handle. */
function barLoad(bar: string): {
  prop: string;
  hand: "right";
  other: string;
  handle: string;
} {
  return { prop: bar, hand: "right", other: "gripLeft", handle: "gripRight" };
}

/**
 * Take a barbell: the right hand grasps it and lifts it clear, and the
 * workout's `load` then lays the left hand on its other handle.
 *
 * @param bar The barbell's id.
 * @param lift How far the right hand lifts it, metres.
 * @returns The pick up.
 */
function takeBar(bar: string, lift: number): SceneBuild.Action[] {
  return [act("pickUp", { prop: bar, handle: "gripRight", lift })];
}

/** The gym scenes composed from the workout rows and the gym archetypes of #3392. */
export const SCENES_GYM: readonly IScene[] = [
  scene(
    {
      id: "gym-floor",
      title: "Gym floor",
      summary:
        "A strength floor: a back squat from the rack and a deadlift from the platform, strict pull-ups, dips and a farmer's carry.",
      setting: "gym",
      roles: {
        ada: "squat",
        bo: "deadlift",
        di: "pull-ups",
        ed: "dips",
        fe: "farmer's walk",
      },
      needs: [],
      skill: "elite",
      featured: 8,
    },
    "gym",
    [
      // Out of the rack, two steps back, then the working set.
      person("ada", "m2", -2.4, 0, 0, [
        ...takeBar("ada-bar", 0.05),
        act("step", { direction: "back", steps: 2 }),
        act("backSquat", { count: 3, load: barLoad("ada-bar") }),
      ]),
      // The f1 body's left grip misses the bar's other handle by 11 mm
      // (G-S2-78), so the deadlift is pulled on m1 until the load lands.
      person("bo", "m1", -0.8, 0, 0, [
        ...takeBar("bo-bar", 0.1),
        act("deadlift", { count: 3, load: barLoad("bo-bar") }),
      ]),
      person("di", "f2", 0.8, 0, 0, [
        act("pullUp", {
          count: 3,
          stay: true,
          on: { prop: "pullBar", affordance: "bar" },
        }),
        act("deadHang", {
          hold: 0.8,
          on: { prop: "pullBar", affordance: "bar" },
        }),
      ]),
      person("ed", "m1", 2.4, 0, 0, [
        act("dip", {
          count: 4,
          on: { prop: "dips", affordance: "barLeft", other: "barRight" },
        }),
      ]),
      // The carry is walked without the bells until a held pair can ride
      // the walk (#3528).
      person("fe", "m2", 4, -1.6, 0, [
        act("farmersWalk", { to: to(4, 2) }),
        act("farmersWalk", { to: to(4, -1.6) }),
      ]),
    ],
    [
      {
        ...object("rack", "createRack", "squat", -2.4, 0.55, 0, 0, {
          rest: RACK_REST,
        }),
        fixed: true,
      },
      object(
        "ada-bar",
        "createBarbell",
        "mens",
        -2.4,
        0.55 - RACK_HOOK,
        0,
        RACK_REST,
      ),
      object("bo-bar", "createBarbell", "mens", -0.8, 0.3, 0, BAR_ON_FLOOR),
      object("pullBar", "createPullUpBar", "gym", 0.8, 0),
      object("dips", "createParallelBars", "dipStation", 2.4, 0),
    ],
  ),
  scene(
    {
      id: "yoga-class",
      title: "Yoga class",
      summary:
        "Four students follow a teacher through mountain, warrior one, warrior two, triangle and tree, the holds shortened for the film.",
      setting: "gym",
      roles: {
        tea: "teacher",
        s1: "student",
        s2: "student",
        s3: "student",
        s4: "student",
      },
      needs: [],
    },
    "yoga",
    [
      person("tea", "f1", 0, 2.4, 180, [
        act("mountainPose"),
        act("warriorOne", { count: 1, hold: 2, stay: true }),
        act("warriorTwo", { count: 1, hold: 2, stay: true }),
        act("triangle", { count: 1, hold: 2 }),
        act("treePose", { hold: 2.5 }),
      ]),
      ...[-1.5, -0.5, 0.5, 1.5].map(
        (x: number, i: number): SceneBuild.Performer =>
          person(
            `s${i + 1}`,
            ["m1", "f2", "m2", "f1"][i]!,
            x,
            0,
            0,
            [
              act("mountainPose"),
              act("warriorOne", { count: 1, hold: 2, stay: true }),
              act("warriorTwo", { count: 1, hold: 2, stay: true }),
              act("triangle", { count: 1, hold: 2 }),
              act("treePose", { hold: 2.5 }),
            ],
            i % 2 === 0 ? "amateur" : "novice",
          ),
      ),
    ],
  ),
  scene(
    {
      id: "core-class",
      title: "Core class",
      summary:
        "Four people work the core on the floor: curl-ups and dead bugs, bird dogs and a plank, side bridges, and glute bridges and mountain climbers.",
      setting: "gym",
      roles: { gi: "member", ha: "member", io: "member", ju: "member" },
      needs: [],
      view: "side",
    },
    "core",
    [
      // McGill's big three hold each repetition 8 to 10 s; the film keeps
      // the order and shortens the holds.
      person("gi", "f1", -1.5, 0, 0, [
        act("crunch", { count: 3, hold: 1.5, stay: true }),
        act("deadBug", { count: 4 }),
      ]),
      person("ha", "m1", -0.5, 0, 0, [
        act("birdDog", { count: 2, hold: 1.5 }),
        act("plank", { count: 1, hold: 3 }),
      ]),
      person("io", "f2", 0.5, 0, 0, [
        act("sidePlank", { count: 1, hold: 3 }),
        act("sidePlank", { count: 1, hold: 3 }),
      ]),
      person("ju", "m2", 1.5, 0, 0, [
        act("gluteBridge", { count: 3, hold: 0.5, stay: true }),
        act("mountainClimber", { count: 6, hold: 0 }),
      ]),
    ],
  ),
  scene(
    {
      id: "stretching-circle",
      title: "Stretching circle",
      summary:
        "Four runners in a circle cool down with static stretches for the legs, hips and shoulders, the holds shortened for the film.",
      setting: "gym",
      roles: { ka: "runner", lo: "runner", mi: "runner", no: "runner" },
      needs: [],
    },
    "stretch",
    [
      person("ka", "f1", 0, 0, 0, [
        act("quadStretch", { side: "left", hold: 2 }),
        act("quadStretch", { side: "right", hold: 2 }),
        act("calfStretch", { count: 1, hold: 2 }),
      ]),
      person("lo", "m1", 1.4, 1.4, 270, [
        // A standing toe touch is the hamstring stretch the spec names, but
        // its stoop does not reach the toes on this body (G-S2-77); the
        // kneeling hip flexor stretch and the chest opener stand in.
        act("hipFlexorStretch"),
        act("chestStretch", { count: 1, hold: 2 }),
      ]),
      person("mi", "f2", 0, 2.8, 180, [
        act("shoulderStretch", { side: "right", hold: 2 }),
        act("shoulderStretch", { side: "left", hold: 2 }),
        act("tricepsStretch", { count: 1, hold: 2 }),
      ]),
      person("no", "m2", -1.4, 1.4, 90, [
        act("seatedFold", { hold: 2.5 }),
        act("hurdlerStretch", { hold: 2.5 }),
      ]),
    ],
  ),
  scene(
    {
      id: "boxing-class",
      title: "Boxing class",
      summary:
        "A coach leads three members in shadow-boxing: a jab and a cross, the lead hook, the cross again, a lead uppercut, then jumping jacks and high knees together.",
      setting: "gym",
      roles: { coa: "coach", m1: "member", m2: "member", m3: "member" },
      needs: [],
      refusedUntil: 3528,
      skill: "novice",
    },
    "boxing",
    [
      ...(
        [
          ["coa", "m2", 0, 1.5, 180],
          ["m1", "f1", -1.2, 0, 0],
          ["m2", "m1", 0, 0, 0],
          ["m3", "f2", 1.2, 0, 0],
        ] as const
      ).map(
        ([subject, body, x, z, yaw]): SceneBuild.Performer => {
          // Shadow-boxing: each punch at head height a forearm ahead of the
          // performer, in the air, never at another person.
          const ahead: number = yaw === 0 ? 1 : -1;
          const air = (
            reach: number,
            height: number,
          ): SceneBuild.PointTarget => ({
            kind: "point",
            frame: "world",
            at: { x, y: height, z: z + ahead * reach },
          });
          return person(subject, body, x, z, yaw, [
            act("guard"),
            act("jab", { at: air(0.75, 1.55) }),
            act("cross", { at: air(0.75, 1.55) }),
            act("hook", { at: air(0.5, 1.55) }),
            act("cross", { at: air(0.75, 1.55) }),
            act("uppercut", { at: air(0.45, 1.5) }),
            act("guard", { duration: 0.3 }),
            act("exercise", {
              kind: "jumpingJack",
              count: 4,
              tempo: {
                eccentricSeconds: 0.5,
                bottomPauseSeconds: 0,
                concentricSeconds: 0.5,
              },
            }),
            act("exercise", {
              kind: "highKnees",
              count: 4,
              tempo: {
                eccentricSeconds: 0.3,
                bottomPauseSeconds: 0,
                concentricSeconds: 0.3,
              },
            }),
          ]);
        },
      ),
    ],
  ),
];
