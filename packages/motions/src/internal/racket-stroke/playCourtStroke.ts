import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";
import { ENTERED_ROOT } from "../reference-frames/ENTERED_ROOT";
import { armLengths } from "../throwing/releaseWrist";
import { COURT_STROKE_PROFILES } from "./COURT_STROKE_PROFILES";
import type { CourtStrokeKind } from "./CourtStrokeKind";
import type { CourtStrokeOffset } from "./CourtStrokeOffset";
import type { ICourtStrokeProfile } from "./ICourtStrokeProfile";

/** One stroke by the hand or the racket it holds. */
export interface ICourtStroke {
  /** The stroke. */
  kind: CourtStrokeKind;

  /** What may take over from it, beside standing and walking. */
  family: "racket" | "ballSport";

  /** The striking hand; the dominant one when absent. */
  hand?: AutoMovieHumanSide;

  /** The held racket; the hand itself strikes when absent. */
  implement?: string;

  /** Where the contact is, world metres; where the stroke puts it when absent. */
  contactAt?: IAutoMovieVector3;

  /** How it is performed. */
  manner?: IAutoMovieMotionManner;
}

type Instant =
  | "start"
  | "approach"
  | "stepStart"
  | "plant"
  | "ready"
  | "strokeStart"
  | "takeoff"
  | "stroke"
  | "landing"
  | "strokeEnd"
  | "relax"
  | "end";

/** Step in, draw back, strike at `stroke`, on the ground or in the air, and return. */
export function playCourtStroke(
  context: IAutoMovieMotionHumanActionContext,
  stroke: ICourtStroke,
): ReturnType<typeof performLayered> {
  const { kind, family, implement, manner }: ICourtStroke = stroke;
  const profile: ICourtStrokeProfile = COURT_STROKE_PROFILES[kind];
  const [prepare, attack, recover]: ICourtStrokeProfile["beats"] = profile.beats;
  const half: number = profile.air / 2;
  // The flight times its own phases: up to its apex, where the stroke falls,
  // and down to the second its feet land.
  const arc: IAutoMovieMotionHumanOperand<Instant> | undefined =
    half > 0
      ? AutoMovieMotionHumanFlight.arc<Instant>({
          start: "takeoff",
          end: "landing",
          launch: declareLaunch(profile),
        })
      : undefined;
  const hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    stroke.hand ?? { type: "dominant", limb: "hand" };
  function byHand(
    act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return actWithHand(hand, act);
  }
  return performLayered<Instant>(context, {
    decisive: "stroke",
    interrupts: defineHumanCuts({
      rows: (["stand", "walk", family] as const).map((target) => ({
        target,
        window: "fromRelax",
        blend: "deliberate",
      })),
    }),
    timing: {
      phases: [
        { name: "approach", length: scaled(0.18 * prepare), event: false },
        { name: "stepStart", length: scaled(0.68 * prepare) },
        { name: "plant", length: scaled(0.14 * prepare) },
        { name: "ready", length: 0, still: true },
        { name: "strokeStart", length: scaled(attack - half) },
        ...(arc !== undefined
          ? [
              {
                name: "takeoff",
                length: { type: "operation", operation: arc, end: "apex" },
              } as const,
              {
                name: "stroke",
                length: { type: "operation", operation: arc, start: "apex" },
              } as const,
              {
                name: "landing",
                length: scaled(0.56 * recover - half),
              } as const,
            ]
          : [{ name: "stroke", length: scaled(0.56 * recover) } as const]),
        { name: "strokeEnd", length: scaled(0.11 * recover) },
        { name: "relax", length: scaled(0.33 * recover) },
      ],
      ...(manner === undefined ? {} : { manner }),
    },
    body: [
      ...declareFeet(profile, arc).map(byHand),
      ...(
        [
          [profile.chamber, "start", "ready", "stroke"],
          [profile.hit, "ready", "stroke", "end"],
        ] as const
      ).flatMap(([offset, start, peak, end]) =>
        declareTrunk(offset, {
          start,
          end,
          rise: { start, end: peak },
          fall:
            end === "stroke"
              ? { start: peak, end }
              : { start: "relax", end },
        }).map(byHand),
      ),
    ],
    limbs: [
      byHand((side) => strikeArm(stroke, side, side)),
      byHand((side) => {
        const other: AutoMovieHumanSide = AutoMovieMotionHumanDominance.other(side);
        return profile.paired === true
          ? strikeArm(stroke, side, other)
          : freeArm(profile, side, other, kind === "tennisServe");
      }),
      ...(implement === undefined
        ? []
        : [
            byHand((side) =>
              AutoMovieMotionHumanCustody.prepareCarry({
                prop: implement,
                sides: [side],
                start: "start",
                end: "end",
              })),
          ]),
    ],
  });
}

/** Seconds at a stature of 1.75 m. */
function scaled(duration: number): IAutoMovieMotionHumanPhasesScaled {
  return { type: "scaled", duration, by: "stature", reference: 1.75 };
}

/** The sign of a side along the performer's left. */
function leftward(side: AutoMovieHumanSide): 1 | -1 {
  return side === "left" ? 1 : -1;
}

type Act = (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>;

/** Step onto the lead foot, sink and rise, or jump, and step back. */
function declareFeet(
  profile: ICourtStrokeProfile,
  arc: IAutoMovieMotionHumanOperand<Instant> | undefined,
): Act[] {
  const { step, sameFoot, sink }: ICourtStrokeProfile = profile;
  const depth = { shares: { stature: sink } };
  function foot(side: AutoMovieHumanSide): {
    lead: AutoMovieHumanSide;
    entered: IAutoMovieMotionFrameTarget;
  } {
    const lead: AutoMovieHumanSide = sameFoot
      ? side
      : AutoMovieMotionHumanDominance.other(side);
    return {
      lead,
      entered: { type: "site", site: lead === "left" ? "ballLeft" : "ballRight" },
    };
  }
  const steps: boolean = step[0] !== 0 || step[1] !== 0;
  function back(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanBase.IFootfall<Instant>[] {
    const { lead, entered }: ReturnType<typeof foot> = foot(side);
    return steps
      ? [{ side: lead, leave: "relax", time: "end", kept: true, target: entered }]
      : [];
  }
  function approach(side: AutoMovieHumanSide): ReturnType<typeof back> {
    const { lead, entered }: ReturnType<typeof foot> = foot(side);
    return steps
      ? [
          {
            side: lead,
            leave: "stepStart",
            time: "plant",
            kept: true,
            // Beside the entered ball in the body's heading: a foot site's
            // own +Z runs across the foot.
            target: {
              type: "proportional",
              of: { type: "root" },
              axes: "heading",
              x: { from: entered, shares: { stature: leftward(side) * step[0] } },
              y: { from: entered },
              z: { from: entered, shares: { stature: step[1] } },
            },
          },
        ]
      : [];
  }
  if (arc === undefined)
    return [
      (side) =>
        AutoMovieMotionHumanBase.footwork({
          start: "start",
          end: "end",
          lift: STEP_LIFT,
          steps: [...approach(side), ...back(side)],
          sink: [
            { time: "ready", depth },
            { time: "strokeEnd", depth: 0 },
          ],
        }),
    ];
  const launch: IAutoMovieMotionHumanFlight.ILaunch = declareLaunch(profile);
  return [
    (side) =>
      AutoMovieMotionHumanBase.footwork({
        start: "start",
        end: "ready",
        lift: STEP_LIFT,
        steps: approach(side),
        sink: [{ time: "ready", depth }],
      }),
    () =>
      AutoMovieMotionHumanFlight.takeoff<Instant>({
        start: "ready",
        lowest: "ready",
        time: "takeoff",
        feet: "both",
        launch,
        arms: false,
      }),
    () => arc,
    () =>
      AutoMovieMotionHumanFlight.land<Instant>({
        time: "landing",
        end: "relax",
        feet: "both",
      }),
    ...(steps
      ? [
          (side: AutoMovieHumanSide) =>
            AutoMovieMotionHumanBase.footwork<Instant>({
              start: "relax",
              end: "end",
              lift: STEP_LIFT,
              steps: back(side),
            }),
        ]
      : []),
  ];
}

const STEP_LIFT = { stature: 0.035 } as const;

/** The jump's course: up and back to its level over the profile's air time. */
function declareLaunch(
  profile: ICourtStrokeProfile,
): IAutoMovieMotionHumanFlight.ILaunch {
  return { type: "course", duration: scaled(profile.air) };
}

/** Turn the body over the feet, turn the chest on it and pitch it. */
function declareTrunk(
  [heading, chest, pitch]: CourtStrokeOffset,
  over: Pick<
    IAutoMovieMotionHumanTrunk.ITurn<Instant>,
    "start" | "end" | "rise" | "fall"
  >,
): Act[] {
  return [
    ...(
      [
        ["hips", heading],
        ["spine", chest],
      ] as const
    )
      .filter(([, degrees]) => degrees !== 0)
      .map(
        ([share, degrees]): Act =>
          (side) =>
            AutoMovieMotionHumanTrunk.turn({
              ...over,
              share,
              by: { type: "yaw", degrees: leftward(side) * degrees },
            }),
      ),
    ...(pitch === 0
      ? []
      : [
          (): ReturnType<Act> =>
            AutoMovieMotionHumanTrunk.lean({
              ...over,
              share: "hips",
              toward: { type: "heading", azimuth: pitch > 0 ? 0 : 180 },
              angle: Math.abs(pitch),
            }),
        ]),
  ];
}

/** The point midway between the shoulders, in the heading the action is entered on. */
const SHOULDERS: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: ENTERED_ROOT,
  b: {
    type: "between",
    a: { type: "place", name: "shoulder", side: "left" },
    b: { type: "place", name: "shoulder", side: "right" },
  },
  share: 1,
  axes: "a",
};

/** Drive a hand, or the racket in it, from the draw through the contact. */
function strikeArm(
  { kind, implement, contactAt }: ICourtStroke,
  striking: AutoMovieHumanSide,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanOperand<Instant> {
  const { reach, drive, finish, balance, face, axis, paired }: ICourtStrokeProfile =
    COURT_STROKE_PROFILES[kind];
  const out: 1 | -1 = leftward(striking);
  const [place, mate]: readonly [CourtStrokeOffset, CourtStrokeOffset] =
    side === striking ? [reach, balance] : [balance, reach];
  const facing: IAutoMovieMotionFrameTargetProportional.IFacing = {
    y: { x: out * face[0], y: face[1], z: face[2] },
    z: { x: out * axis[0], y: axis[1], z: axis[2] },
    exact: "y",
  };
  function at(
    of: IAutoMovieMotionFrameTarget,
    offset: CourtStrokeOffset,
    site: "grip" | "face",
  ): IAutoMovieMotionHumanEffectorGoal {
    const effector: IAutoMovieMotionHumanEffector =
      implement === undefined
        ? { type: "hand", side }
        : {
            type: "held",
            prop: implement,
            site,
            axis: { from: "grip", to: "face", edge: "face" },
          };
    return {
      effector,
      target: {
        type: "proportional",
        of,
        x: armLengths(out * offset[0]),
        y: armLengths(offset[1]),
        z: armLengths(offset[2]),
        facing,
      },
      align: "frame",
      track: "live",
    };
  }
  function along(share: -1 | 0 | 1): CourtStrokeOffset {
    return [
      place[0] + share * drive[0],
      place[1] + share * drive[1],
      place[2] + share * drive[2],
    ];
  }
  return AutoMovieMotionHumanReach.arm<Instant>({
    side,
    stages: [
      { type: "goal", goal: at(SHOULDERS, along(-1), "grip"), start: "ready" },
      {
        type: "goal",
        goal:
          contactAt === undefined
            ? at(SHOULDERS, along(0), "grip")
            : at(
                {
                  type: "between",
                  a: ENTERED_ROOT,
                  b: floorPoint(contactAt),
                  share: 1,
                  axes: "a",
                },
                // Two hands meet the contact on either side of it.
                paired === true
                  ? [
                      (place[0] - mate[0]) / 2,
                      (place[1] - mate[1]) / 2,
                      (place[2] - mate[2]) / 2,
                    ]
                  : [0, 0, 0],
                "face",
              ),
        start: "stroke",
        touch: true,
      },
      {
        type: "goal",
        goal: at(
          SHOULDERS,
          side === striking && finish !== undefined ? finish : along(1),
          "grip",
        ),
        start: "strokeEnd",
        end: "relax",
      },
    ],
    back: "end",
  });
}

/** Open the free hand on its own side, or reach up with it as after a toss. */
function freeArm(
  { balance: [out, up, forward] }: ICourtStrokeProfile,
  striking: AutoMovieHumanSide,
  side: AutoMovieHumanSide,
  toss: boolean,
): IAutoMovieMotionHumanOperand<Instant> {
  const sign: 1 | -1 = leftward(striking);
  function open(x: number, z: number): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side },
      target: {
        type: "proportional",
        of: { type: "place", name: "shoulder", side },
        axes: "heading",
        x: armLengths(sign * x),
        y: armLengths(up),
        z: armLengths(z),
        facing: toss
          ? { y: { x: sign, y: 0, z: 0 }, z: { x: 0, y: 1, z: 0 }, exact: "y" }
          : {
              y: { x: -sign * 0.65, y: 0.76, z: 0 },
              z: { x: 0, y: 0.2, z: 1 },
              exact: "y",
            },
      },
      align: "frame",
      track: "live",
    };
  }
  return AutoMovieMotionHumanReach.arm<Instant>({
    side,
    stages: [
      {
        type: "goal",
        goal: open(0.72 * out, forward),
        start: "ready",
        // The tossing arm reaches up through loading (Kovacs and Ellenbecker
        // 2011) and drops as the feet leave.
        ...(toss ? { end: "takeoff" as const } : {}),
      },
      ...(toss
        ? []
        : [
            {
              type: "goal" as const,
              goal: open(out, 0.6 * forward),
              start: "stroke" as const,
              end: "relax" as const,
            },
          ]),
    ],
    back: "end",
  });
}
