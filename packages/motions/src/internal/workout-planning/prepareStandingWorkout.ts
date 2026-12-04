import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { HUMAN_WORKOUT_RELAX_CUT as RELAX_CUT } from "./HUMAN_WORKOUT_RELAX_CUT";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";

/** Bind the standing repetition and any carried load to the workout clock. */
export function prepareStandingWorkout(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IStanding | AutoMovieMotionHumanWorkout.ILoaded>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const { params, entry }: typeof context = context;
  const row: IRow = ROWS[params.kind];
  const { phases, keys }: IAutoMovieMotionHumanPhases.IRepeated<IAutoMovieMotionHumanExerciseKey.IKey> =
    AutoMovieMotionHumanPhases.repeat(context, {
      enter: { name: "enter", length: row.approach },
      ...(row.approach === 0 ? {} : { first: row.first }),
      count: params.count ?? row.count,
      steps: row.steps,
      hold: params.hold,
      end: "relax",
      ...(params.stay === true
        ? {}
        : {
            release: { name: "release", length: row.approach },
            ...(row.approach === 0 ? {} : { last: upright(entry.posture.joints) }),
          }),
      manner: params.manner,
    });
  const load: readonly IAutoMovieMotionHumanPreparedPart[] = params.load !== undefined
    ? [
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: params.load.prop,
          sides: [params.load.hand ?? "right"],
          start: "start",
          end: "end",
        }),
      ]
    : [];
  if (row.feet !== undefined)
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: row.feet.map(
          (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string> =>
            AutoMovieMotionHumanFoot.entryContact(context, side, row.point),
        ),
        keys: keys.map(
          ({ time, value }): IAutoMovieMotionHumanBase.ISupportKey<string> => ({
            time,
            posture: value,
            stop: true,
          }),
        ),
        balance: "free",
        ends: "standing",
      }),
      parts: load,
      interrupts: STANDING_CUTS,
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanPose.keys(context, {
        phases,
        channels: UPPER_BODY,
        keys: [
          { time: "start", posture: entry.posture },
          ...keys.map(
            ({ time, value }: IAutoMovieMotionHumanPhases.IRepeatedKey<IAutoMovieMotionHumanExerciseKey.IKey>):
              IAutoMovieMotionHumanPose.IKey<string> => ({
                time,
                posture: {
                  ...entry.posture,
                  joints: { ...entry.posture.joints, ...value.joints },
                },
              }),
          ),
        ],
      }),
      ...load,
    ],
    interrupts: STANDING_CUTS,
  });
}

type IStep = IAutoMovieMotionHumanPhases.IRepeatedStep<IAutoMovieMotionHumanExerciseKey.IKey>;

/** Entry pose and one ordered cycle of a standing workout. */
interface IRow {
  approach: number;
  count: number;
  first: IAutoMovieMotionHumanExerciseKey.IKey;
  steps: readonly [IStep, ...IStep[]];
  feet?: readonly AutoMovieHumanSide[];
  point?: "ball";
}

const UPPER_BODY: readonly AutoMovieMotionHumanChannel[] = [
  "trunk",
  "leftArm",
  "rightArm",
];
const BOTH_FEET: readonly AutoMovieHumanSide[] = ["left", "right"];
const STANDING_CUTS: IAutoMovieMotionHumanPreparedCuts = {
  stand: RELAX_CUT,
  walk: RELAX_CUT,
  workout: RELAX_CUT,
};

/** Name the angles shared by the two arms. */
function arms(
  upper: readonly [number, number, number],
  elbow: number,
): IAutoMovieMotionHumanJoints.Angles {
  return {
    leftUpperArm: upper,
    rightUpperArm: upper,
    leftLowerArm: [elbow, 0, 0],
    rightLowerArm: [elbow, 0, 0],
  };
}

/** Name the angles shared by the two bearing legs. */
function legs(
  hip: number,
  knee: number,
  ankle: number,
): IAutoMovieMotionHumanJoints.Angles {
  return {
    leftUpperLeg: [hip, 0, 0],
    rightUpperLeg: [hip, 0, 0],
    leftLowerLeg: [knee, 0, 0],
    rightLowerLeg: [knee, 0, 0],
    leftFoot: [ankle, 0, 0],
    rightFoot: [ankle, 0, 0],
  };
}

/** State an upright exercise key. */
function upright(
  joints: IAutoMovieMotionHumanJoints.Angles,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return { yaw: 0, pitch: 0, roll: 0, lift: 0, joints };
}

/** State a pitched exercise key. */
function pitched(
  pitch: number,
  neck: number,
  joints: IAutoMovieMotionHumanJoints.Angles,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return {
    yaw: 0,
    pitch,
    roll: 0,
    lift: 0,
    joints: { neck: [neck, 0, 0], ...joints },
  };
}

/** State the first beat and the two arrivals of a reciprocating row. */
function pair(
  approach: number,
  count: number,
  first: IAutoMovieMotionHumanExerciseKey.IKey,
  travel: IStep,
  back: Omit<IStep, "key">,
  feet?: readonly AutoMovieHumanSide[],
): IRow {
  return {
    approach,
    count,
    first,
    steps: [travel, { ...back, key: first }],
    ...(feet === undefined ? {} : { feet }),
  };
}

const REST: IAutoMovieMotionHumanExerciseKey.IKey = upright({});
const SQUAT_RACK: IAutoMovieMotionHumanJoints.Angles = arms([20, 60, 0], 140);
const FRONT_RACK: IAutoMovieMotionHumanJoints.Angles = arms([85, 5, 0], 145);
const GOBLET_RACK: IAutoMovieMotionHumanJoints.Angles = arms([35, 5, 0], 135);
const GOOD_MORNING_RACK: IAutoMovieMotionHumanJoints.Angles = arms(
  [20, 80, 0],
  140,
);
const ROCK_ARMS: IAutoMovieMotionHumanJoints.Angles = arms([20, 15, 0], 70);
const CHEST_STRETCH: IAutoMovieMotionHumanExerciseKey.IKey = upright({
  chest: [-10, 0, 0],
  ...arms([-15, 90, 0], 3),
});
const CLOSED_HOLD: IAutoMovieMotionHumanExerciseKey.IKey = upright({
  leftUpperArm: [60, 70, 0],
  leftLowerArm: [80, 0, 0],
  rightUpperArm: [70, 30, 0],
  rightLowerArm: [85, 0, 0],
});
const TRICEPS_STRETCH: IAutoMovieMotionHumanExerciseKey.IKey = upright({
  leftUpperArm: [150, 0, 0],
  leftLowerArm: [100, 0, 0],
  rightUpperArm: [170, 0, 0],
  rightLowerArm: [140, 0, 0],
});
const ARABESQUE: IAutoMovieMotionHumanExerciseKey.IKey = pitched(15, 0, {
  ...arms([60, 70, 0], 10),
  leftUpperLeg: [15, 0, 17.5],
  rightUpperLeg: [-40, 0, 35],
  rightFoot: [-30, 0, 0],
});
const BLOCK_CHAMBER: IAutoMovieMotionHumanExerciseKey.IKey = upright({
  ...arms([-10, 5, 0], 90),
  rightUpperArm: [60, 0, 0],
  rightLowerArm: [140, 0, 0],
});
const BENT_ROW: IAutoMovieMotionHumanJoints.Angles = legs(72, 20, 8);
const CLEAN_START: IAutoMovieMotionHumanExerciseKey.IKey =
  pitched(65, 0, { ...legs(115, 75, 25), ...arms([65, 0, 0], 3) });

/** The standing rows' provisional clinical angles and cue seconds. */
const ROWS: Readonly<Record<AutoMovieMotionHumanWorkout.Standing, IRow>> = {
  arabesque: {
    approach: 1.5,
    count: 1,
    first: ARABESQUE,
    steps: [{ leave: "reach", arrive: "reachEnd", seconds: 0, key: ARABESQUE, hold: 3 }],
    feet: ["left"],
  },
  armCircles: {
    approach: 0.3,
    count: 5,
    first: upright(arms([0, 5, 0], 3)),
    steps: [
      { leave: "lift", arrive: "front", seconds: 0.35, key: upright(arms([90, 5, 0], 3)) },
      { leave: "raise", arrive: "up", seconds: 0.35, key: upright(arms([175, 5, 0], 3)) },
      { leave: "open", arrive: "side", seconds: 0.35, key: upright(arms([0, 90, 0], 3)) },
      { leave: "lower", arrive: "down", seconds: 0.35, key: upright(arms([0, 5, 0], 3)) },
    ],
  },
  backSquat: pair(
    0.8, 5, upright(SQUAT_RACK),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(35, -10, { ...legs(120, 115, 30), ...SQUAT_RACK }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  bentOverRow: pair(
    0.8, 5, pitched(60, -10, { ...BENT_ROW, ...arms([60, 0, 0], 3) }),
    { leave: "row", arrive: "top", seconds: 0.9, key: pitched(60, -10, { ...BENT_ROW, ...arms([15, 10, 0], 110) }) },
    { leave: "lower", arrive: "hang", seconds: 1.2 }, BOTH_FEET,
  ),
  calfRaise: {
    ...pair(
      0, 8, REST,
      { leave: "raise", arrive: "top", seconds: 0.6, hold: 0.3, key: upright({
        leftFoot: [-30, 0, 0], rightFoot: [-30, 0, 0],
        leftToes: [30, 0, 0], rightToes: [30, 0, 0],
      }) },
      { leave: "recover", arrive: "stood", seconds: 0.8 }, BOTH_FEET,
    ),
    point: "ball",
  },
  chestTrap: {
    approach: 0,
    count: 1,
    first: REST,
    steps: [
      {
        leave: "open",
        arrive: "contact",
        seconds: 0.3,
        key: pitched(-12, 0, {
          ...legs(-12, 0, 0),
          ...arms([0, 50, 0], 30),
          chest: [-8, 0, 0],
        }),
        hold: 0.2,
      },
      { leave: "reset", arrive: "stood", seconds: 0.4, key: REST },
    ],
    feet: BOTH_FEET,
  },
  chestStretch: {
    approach: 1.5,
    count: 1,
    first: CHEST_STRETCH,
    steps: [{ leave: "reach", arrive: "reachEnd", seconds: 0, key: CHEST_STRETCH, hold: 20 }],
  },
  closedHold: {
    approach: 1,
    count: 1,
    first: CLOSED_HOLD,
    steps: [{ leave: "reach", arrive: "reachEnd", seconds: 0, key: CLOSED_HOLD, hold: 5 }],
  },
  curl: pair(
    0.8, 5, upright(arms([0, 5, 0], 5)),
    { leave: "curl", arrive: "top", seconds: 0.9, key: upright(arms([0, 5, 0], 140)) },
    { leave: "lower", arrive: "down", seconds: 1.2 },
  ),
  deadlift: pair(
    0, 5, REST,
    { leave: "lower", arrive: "bottom", seconds: 1.5, key: pitched(70, -25, { ...legs(120, 75, 25), ...arms([70, 5, 0], 3) }) },
    { leave: "reset", arrive: "stood", seconds: 1.2 }, BOTH_FEET,
  ),
  frontRaise: pair(
    0.8, 5, upright(arms([0, 3, 0], 5)),
    { leave: "raise", arrive: "top", seconds: 0.9, key: upright(arms([88, 3, 0], 5)) },
    { leave: "lower", arrive: "down", seconds: 1.2 },
  ),
  frontSquat: pair(
    0.8, 5, upright(FRONT_RACK),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(20, -10, { ...legs(105, 120, 35), ...FRONT_RACK }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  gobletSquat: pair(
    0.8, 5, upright(GOBLET_RACK),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(25, -10, { ...legs(112, 120, 33), ...GOBLET_RACK }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  goodMorning: pair(
    0.8, 5, upright(GOOD_MORNING_RACK),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(65, -10, { ...legs(75, 15, 5), ...GOOD_MORNING_RACK }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  header: {
    approach: 0,
    count: 1,
    first: REST,
    steps: [
      {
        leave: "load",
        arrive: "loaded",
        seconds: 0.3,
        key: pitched(-12, -10, { ...legs(-12, 0, 0), ...arms([0, 25, 0], 40) }),
      },
      {
        leave: "snap",
        arrive: "contact",
        seconds: 0.12,
        key: pitched(15, 15, { ...legs(15, 0, 0), ...arms([0, 25, 0], 40) }),
      },
      { leave: "reset", arrive: "stood", seconds: 0.3, key: REST },
    ],
    feet: BOTH_FEET,
  },
  kettlebellSwing: pair(
    0.8, 8, pitched(50, -20, { ...legs(70, 30, 10), ...arms([25, 0, 0], 3) }),
    { leave: "swing", arrive: "float", seconds: 0.4, key: pitched(-3, 0, { ...legs(-3, 0, 0), ...arms([87, 0, 0], 3) }) },
    { leave: "drop", arrive: "back", seconds: 0.5 }, BOTH_FEET,
  ),
  lateralRaise: pair(
    0.8, 5, upright(arms([0, 8, 0], 10)),
    { leave: "raise", arrive: "top", seconds: 0.9, key: upright(arms([0, 88, 0], 10)) },
    { leave: "lower", arrive: "down", seconds: 1.2 },
  ),
  legSwings: {
    approach: 0,
    count: 6,
    first: REST,
    steps: [
      { leave: "swing", arrive: "front", seconds: 0.4, key: upright({ rightUpperLeg: [60, 0, 0], rightLowerLeg: [5, 0, 0] }) },
      { leave: "swingBack", arrive: "behind", seconds: 0.5, key: pitched(5, 0, { leftUpperLeg: [5, 0, 0], rightUpperLeg: [-15, 0, 0], rightLowerLeg: [15, 0, 0] }) },
      { leave: "reset", arrive: "stood", seconds: 0.4, key: REST },
    ],
    feet: ["left"],
  },
  lowBlock: pair(
    0.4, 1, BLOCK_CHAMBER,
    { leave: "block", arrive: "blocked", seconds: 0.2, hold: 0.3, key: upright({
      ...arms([-10, 5, 0], 90),
      rightUpperArm: [30, 10, 0],
      rightLowerArm: [10, 0, 0],
    }) },
    { leave: "chamber", arrive: "chambered", seconds: 0.3 },
  ),
  overheadPress: pair(
    0.8, 5, upright(arms([70, 20, 0], 140)),
    { leave: "press", arrive: "lockout", seconds: 1, key: upright(arms([178, 0, 0], 3)) },
    { leave: "lower", arrive: "rack", seconds: 1 },
  ),
  powerClean: {
    approach: 1,
    count: 1,
    first: CLEAN_START,
    steps: [
      { leave: "pull", arrive: "extension", seconds: 0.45, key: pitched(-5, 0, {
        ...legs(-5, 0, -15), ...arms([0, 0, 0], 3),
      }) },
      { leave: "turnOver", arrive: "catch", seconds: 0.3, hold: 0.2, key: pitched(
        10, 0, { ...legs(47, 55, 18), ...FRONT_RACK },
      ) },
      { leave: "recover", arrive: "rack", seconds: 0.8, hold: 0.5, key: upright(FRONT_RACK) },
      { leave: "set", arrive: "start", seconds: 1, hold: 0.3, key: CLEAN_START },
    ],
    feet: BOTH_FEET,
  },
  risingBlock: pair(
    0.4, 1, BLOCK_CHAMBER,
    { leave: "block", arrive: "blocked", seconds: 0.2, hold: 0.3, key: upright({
      ...arms([-10, 5, 0], 90),
      rightUpperArm: [100, 30, 0],
      rightLowerArm: [100, 0, 0],
    }) },
    { leave: "chamber", arrive: "chambered", seconds: 0.3 },
  ),
  romanianDeadlift: pair(
    0.8, 5, upright(arms([0, 5, 0], 3)),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(60, -10, { ...legs(70, 15, 5), ...arms([60, 0, 0], 3) }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  shrug: pair(
    0.8, 8, upright({ leftLowerArm: [5, 0, 0], rightLowerArm: [5, 0, 0] }),
    { leave: "shrug", arrive: "top", seconds: 0.6, key: upright({
      leftLowerArm: [5, 0, 0], rightLowerArm: [5, 0, 0],
      leftShoulder: [0, 20, 0], rightShoulder: [0, 20, 0],
    }) },
    { leave: "lower", arrive: "down", seconds: 0.8 },
  ),
  streetRock: pair(
    0.5, 4, upright({ ...legs(15, 25, 12), ...ROCK_ARMS, chest: [5, 0, 15], spine: [5, 0, 5], neck: [10, 0, 0] }),
    { leave: "rock", arrive: "up", seconds: 0.25, key: upright({
      ...legs(5, 8, 4), ...ROCK_ARMS, chest: [0, 0, -15], spine: [0, 0, -5], neck: [-5, 0, 0],
    }) },
    { leave: "drop", arrive: "down", seconds: 0.25 }, BOTH_FEET,
  ),
  thighTrap: {
    approach: 0,
    count: 1,
    first: REST,
    steps: [
      {
        leave: "lift",
        arrive: "contact",
        seconds: 0.3,
        key: upright({
          ...arms([0, 30, 0], 12),
          rightUpperLeg: [70, 0, 0],
          rightLowerLeg: [80, 0, 0],
        }),
        hold: 0.2,
      },
      { leave: "reset", arrive: "stood", seconds: 0.4, key: REST },
    ],
    feet: ["left"],
  },
  tricepsExtension: pair(
    0.8, 5, upright(arms([172, 0, 0], 135)),
    { leave: "extend", arrive: "lockout", seconds: 0.9, key: upright(arms([172, 0, 0], 5)) },
    { leave: "lower", arrive: "bottom", seconds: 1.2 },
  ),
  tricepsStretch: {
    approach: 1.5,
    count: 1,
    first: TRICEPS_STRETCH,
    steps: [{ leave: "reach", arrive: "reachEnd", seconds: 0, key: TRICEPS_STRETCH, hold: 20 }],
  },
};
