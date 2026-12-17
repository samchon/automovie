import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { ENTERED_ROOT } from "../reference-frames/ENTERED_ROOT";
import { SIDES } from "../reference-frames/SIDES";

type Instant =
  | "start"
  | "onYourMarks"
  | "half"
  | "set"
  | "gun"
  | "release"
  | "rearBlockOff"
  | "end";

/** Crouch into the set on the blocks, hold it to the gun and drive away. */
export function playSprintStart(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
): ReturnType<typeof performLayered> {
  const { front, on, hold = 1.5, drive, manner }: IAutoMovieMotionHumanAthletics.IParams =
    context.params;
  const crouch: IAutoMovieMotionHumanPhases.Length = {
    type: "range",
    range: CROUCH,
    share: 0.5,
  };
  return performLayered<Instant>(context, {
    family: "athletics",
    decisive: "set",
    interrupts: defineHumanCuts({
      rows: [
        { target: "run", window: { start: "gun", end: 1 }, blend: "reflex" },
        { target: "stand", window: { start: "gun", end: 1 }, blend: "smooth" },
      ],
    }),
    timing: {
      phases: [
        { name: "onYourMarks", length: crouch },
        { name: "half", length: crouch, event: false },
        { name: "set", length: hold, still: true },
        ...(drive === undefined
          ? [{ name: "gun", length: 0 } as const]
          : ([
              {
                name: "gun",
                length: { type: "latency", sense: "heard", stimulus: "gun" },
                fixed: true,
              },
              { name: "release", length: drive / 2 },
              { name: "rearBlockOff", length: drive / 2 },
            ] as const)),
      ],
      ...(drive === undefined ? {} : { names: { end: "blockExit" } }),
      ...(manner === undefined ? {} : { manner }),
    },
    body: [
      byFront((side) => bearing(context, side)),
      ...(drive === undefined
        ? []
        : [
            AutoMovieMotionHumanTrunk.lean<Instant>({
              start: "release",
              end: "end",
              rise: { start: "release", end: "end" },
              fall: 0,
              toward: { type: "heading", azimuth: 0 },
              // Provisional.
              shift: { shares: { stature: 0.12 } },
            }),
          ]),
    ],
    limbs: [
      ...SIDES.map((side) =>
        AutoMovieMotionHumanHand.shape<Instant>({
          side,
          shape: "bridge",
          start: "onYourMarks",
          ...(drive === undefined ? {} : { end: "release" }),
        }),
      ),
      ...(drive === undefined
        ? []
        : [byFront((side) => recover(AutoMovieMotionHumanDominance.other(side), on))]),
    ],
  });

  /** State an operation for the front foot that is named or that the plates choose. */
  function byFront(
    act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    if (front !== undefined || on === undefined) return act(front ?? "left");
    const by: IAutoMovieMotionHumanSideRule = {
      type: "toward",
      target: { type: "site", entity: on, site: "front" },
    };
    return actBySide(by, act);
  }
}

/** Bear on both blocks and both hands in the measured set. */
function bearing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
  front: AutoMovieHumanSide,
): IAutoMovieMotionHumanOperand<Instant> {
  const { on, drive }: IAutoMovieMotionHumanAthletics.IParams = context.params;
  const rear: AutoMovieHumanSide = AutoMovieMotionHumanDominance.other(front);
  const angles: readonly IAutoMovieMotionHumanFitGoals.IAngle[] = [
    {
      points: knee(front),
      // The front knee stands at 90 degrees, SD 8 (Cavedon et al. 2019, PLoS
      // One 14:e0213979, table 2; "about 90", Harland and Steele 1997). Placed
      // plates leave it the measured spread.
      degrees:
        on === undefined
          ? { type: "exact", value: 90 }
          : { type: "range", minimum: 82, maximum: 98 },
    },
    {
      points: knee(rear),
      // 117 degrees, SD 11 (the same table).
      degrees: { type: "range", minimum: 106, maximum: 128 },
    },
    {
      points: [
        [{ bone: `${front}LowerLeg` }],
        [{ bone: `${front}UpperLeg` }],
        [{ bone: "leftUpperArm" }, { bone: "rightUpperArm" }],
      ],
      // 43 degrees, SD 6 (the same table).
      degrees: { type: "range", minimum: 37, maximum: 49 },
    },
  ];
  // The measured centre belongs to the body-scaled setting.
  const behind: IAutoMovieMotionHumanVariation.IRange | undefined =
    on === undefined && context.body.sex !== undefined
      ? CENTRE[context.body.sex]
      : undefined;
  const centre: Pick<IAutoMovieMotionHumanBase.ISupportKey<Instant>, "centre"> =
    behind === undefined ? {} : { centre: { of: LINE, behind } };
  return AutoMovieMotionHumanBase.support<Instant>({
    contacts: [
      { ...AutoMovieMotionHumanFoot.entryContact(front), end: "half" },
      { ...AutoMovieMotionHumanFoot.entryContact(rear), end: "set" },
      {
        effector: { type: "foot", side: front, point: "ball" },
        target: block("front", front, on),
        start: "half",
      },
      {
        effector: { type: "foot", side: rear, point: "ball" },
        target: block("rear", rear, on),
        start: "set",
        ...(drive === undefined ? {} : { end: "rearBlockOff" }),
      },
      ...SIDES.map((side): IAutoMovieMotionHumanBase.ISupportContact<Instant> => ({
        effector: { type: "hand", side, surface: "indexPad" },
        target: {
          type: "proportional",
          of: LINE,
          x: { shares: { shoulderHalfWidth: side === "left" ? 1 : -1 } },
        },
        start: "set",
        ...(drive === undefined ? {} : { end: "release" }),
      })),
    ],
    keys: (["set", drive === undefined ? "end" : "release"] as const).map(
      (time) => ({ time, posture: {}, angles, ...centre, stop: true }),
    ),
    balance: "static",
  });
}

/** Carry the rear foot forward and up off its block. */
function recover(
  side: AutoMovieHumanSide,
  on: string | undefined,
): IAutoMovieMotionHumanOperand<Instant> {
  const left: IAutoMovieMotionFrameTarget = block("rear", side, on);
  return AutoMovieMotionHumanReach.leg<Instant>({
    side,
    start: "rearBlockOff",
    stages: [
      {
        type: "goal",
        goal: {
          effector: { type: "foot", side, point: "ball" },
          // Provisional.
          target: {
            type: "proportional",
            of: ENTERED_ROOT,
            x: { from: left },
            y: { from: left, shares: { stature: 0.11 } },
            z: { from: left, shares: { stature: 0.24 } },
          },
        },
        start: "end",
        end: "end",
      },
    ],
  });
}

/** A starting block's face, on the placed plate or set from the body. */
function block(
  plate: "front" | "rear",
  side: AutoMovieHumanSide,
  on: string | undefined,
): IAutoMovieMotionFrameTarget {
  if (on !== undefined) return { type: "site", entity: on, site: plate };
  // The anthropometry-driven setting puts the front block 0.60 of the leg's
  // length behind the line and the rear one 0.45 of it behind the front
  // (Cavedon et al. 2019, table 2).
  const behind: number = plate === "front" ? 0.6 : 0.6 + 0.45;
  return {
    type: "proportional",
    of: LINE,
    x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
    z: { shares: { thigh: -behind, shank: -behind } },
    // Provisional angles of the faces above the floor.
    pitch: plate === "front" ? 50 : 65,
  };
}

/** A knee's included angle, from the hip to the ankle. */
function knee(
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanFitGoals.IAngle["points"] {
  return [
    [{ bone: `${side}UpperLeg` }],
    [{ bone: `${side}LowerLeg` }],
    [{ bone: `${side}Foot` }],
  ];
}

/** The start line, a foot's length ahead of where the runner stands. */
const LINE: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: ENTERED_ROOT,
  z: { shares: { footLength: 1 } },
};

/**
 * The centre of mass behind the line in the set, metres, as Valamatos et al.
 * 2022 report it (Int J Environ Res Public Health 19:4074, section 4.1.2).
 */
const CENTRE: Readonly<
  Record<"female" | "male", IAutoMovieMotionHumanVariation.IRange>
> = {
  female: {
    key: "athletics.centre.female",
    novice: 0.162,
    elite: 0.162,
    unit: "m",
    source: {
      type: "cited",
      citation:
        "Ciacci et al. 2017, J Sports Sci 35:1270: 16.2 cm for world-class women (n = 4)",
    },
  },
  male: {
    key: "athletics.centre.male",
    novice: 0.229,
    elite: 0.229,
    unit: "m",
    source: {
      type: "cited",
      citation:
        "Slawinski et al. 2010, J Strength Cond Res 24:896: 22.9 cm for elite men (n = 6)",
    },
  },
};

/** Seconds from standing into the set. */
const CROUCH: IAutoMovieMotionHumanVariation.IRange = {
  key: "athletics.crouch",
  novice: 1.8,
  elite: 1.3,
  unit: "s",
  axis: "timing",
  scatter: [0.12, 0.05],
  source: {
    type: "provisional",
    missing:
      "the seconds from standing behind the blocks to the settled set position for novice and elite sprinters, and their take-to-take spread",
  },
};
