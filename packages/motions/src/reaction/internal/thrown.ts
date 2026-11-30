import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanThrown,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { lieDownPoses } from "../../compose/floor/lieDownPoses";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * A struck body thrown clear of the floor by a blast or a jerk-back
 * (`IAutoMovieMotionHumanThrown`).
 *
 * The body takes its rig's shape over `WINDUP` with the feet planted where
 * they stood (`AutoMovieMotionHumanFoot.plant`): a blast extends it away, the
 * arms flung out; a jerk-back folds the hips over the pulled pelvis. The feet
 * leave the floor at `takeoff`, and the root flies the ballistic path that
 * rises `height` and travels `distance` under standard gravity
 * (`AutoMovieMotionHumanFlight.solve` and `arc`): away from a blast's source,
 * toward a pulling cable. It lands at `land`, where the supine lie's lowest
 * collider meets the floor (`AutoMovieMotionHumanPose.rest`), the trunk and
 * limbs turning over onto the back on the way (`AutoMovieMotionHumanPose.keys`),
 * and lies `hold` seconds. A named `wall` across the path stops the flight at
 * `impact` where the back meets its face, and the body slides down it, braked
 * to half of gravity, to sit on the floor against it. The shape's sizes and
 * the windup scatter from one throw to the next.
 *
 * Events: `takeoff`, `impact` when a wall stops the flight, `land` (also
 * `stroke`: the impact on a wall, the landing otherwise). Nothing cancels
 * it: a thrown performer lands and lies.
 */
export const thrown: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanThrown.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "thrown",
    interrupts: {},
    // A throw interrupts whatever the body was doing, at any instant.
    accepts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "anytime", blend: "reflex" }],
    }),
    plan: act,
  });

/*
 * Seconds the rig's shape takes before the feet leave, about a reaction time
 * of the rig.
 */
const WINDUP: IAutoMovieMotionHumanVariation.IRange = {
  key: "thrown.windup",
  novice: 0.1,
  elite: 0.1,
  unit: "s",
  axis: "timing",
  scatter: [0.15, 0.1],
  source: { type: "provisional", missing: "a measured stunt rig's take-up time" },
};

/*
 * How far the take-off shape goes as a share of its stage reading, scattered
 * from one throw to the next.
 */
const SIZE: IAutoMovieMotionHumanVariation.IRange = {
  key: "thrown.size",
  novice: 1,
  elite: 1,
  unit: "",
  scatter: [0.15, 0.08],
  source: {
    type: "provisional",
    missing: "the trial-to-trial scatter of a thrown body's take-off shape",
  },
};

/*
 * Each rig's take-off shape: the trunk's pitch and the clinical angles,
 * degrees (provisional stage readings). A jerk-back folds the hips and leans
 * the trunk over the pulled pelvis; a blast extends the body away, the arms
 * flung out.
 */
const SHAPES: Readonly<Record<IAutoMovieMotionHumanThrown.Rig, IShape>> = {
  jerkBack: {
    pitch: 35,
    joints: {
      leftUpperLeg: [60, 5, 0],
      rightUpperLeg: [60, 5, 0],
      leftLowerLeg: [20, 0, 0],
      rightLowerLeg: [20, 0, 0],
      leftUpperArm: [60, 10, 0],
      rightUpperArm: [60, 10, 0],
      leftLowerArm: [20, 0, 0],
      rightLowerArm: [20, 0, 0],
    },
  },
  blast: {
    pitch: -15,
    joints: {
      leftUpperLeg: [-5, 10, 0],
      rightUpperLeg: [-5, 10, 0],
      leftLowerLeg: [10, 0, 0],
      rightLowerLeg: [10, 0, 0],
      leftUpperArm: [20, 70, 0],
      rightUpperArm: [20, 70, 0],
      leftLowerArm: [15, 0, 0],
      rightLowerArm: [15, 0, 0],
    },
  },
};

/*
 * Sitting on the floor against the wall the flight struck: the hips folded
 * square with the legs out along the floor, the trunk upright against the
 * face (provisional stage reading).
 */
const SITTING: IShape = {
  pitch: 0,
  joints: {
    leftUpperLeg: [90, 5, 0],
    rightUpperLeg: [90, 5, 0],
    leftLowerLeg: [5, 0, 0],
    rightLowerLeg: [5, 0, 0],
    leftUpperArm: [10, 15, 0],
    rightUpperArm: [10, 15, 0],
    neck: [20, 0, 0],
  },
};

/*
 * A throw's act: the shape over the planted feet, the ballistic flight, and
 * the lie on the floor or the slide down a wall into a sit.
 * Parameter context: The authored rig, source, distance, height, hold and
 * wall.
 * Returns: The act.
 * When the distance or the height is not positive, or the hold is negative.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrown.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanThrown.IParams = context.params;
  const distance: number = HumanBound.above("distance", p.distance, 0, "m");
  const height: number = HumanBound.above("height", p.height, 0, "m");
  const hold: number = HumanBound.least("hold", p.hold ?? 1, 0, "s");
  const rig: IAutoMovieMotionHumanThrown.Rig = p.rig ?? "blast";
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const size: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SIZE });

  // The travel: away from a blast's source, toward a pulling cable, level.
  const travel: IAutoMovieVector3 = direction(context, rig);
  const back: number = context.body.measure.chestDepth / 2;
  const wall: IWall | undefined = struck(context, travel, back, distance);
  const flown: number = wall === undefined ? distance : wall.along;
  const yaw: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, entry.yaw);

  // Where the flight ends: on the floor in the supine lie, or at the wall's
  // face at the take-off height.
  const supine: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> =
    AutoMovieMotionHumanPose.lying({ yaw: entry.yaw, turn: 0 });
  const lying: IAutoMovieMotionHumanPosture = posed(
    entry,
    AutoMovieEngineVector3.add(
      entry.root,
      AutoMovieEngineVector3.scale(travel, flown),
    ),
    {
      pitch: supine.pitch,
      roll: supine.roll,
      joints: lieDownPoses.POSES.supine.joints,
    },
  );
  const ending: IAutoMovieVector3 =
    wall === undefined
      ? {
          ...lying.root,
          y: AutoMovieMotionHumanPose.rest(context, {
            posture: lying,
            support: { type: "surface", under: lying.root },
          }),
        }
      : { ...lying.root, y: entry.root.y };
  const solved: IAutoMovieMotionHumanFlight.ISolved = AutoMovieMotionHumanFlight.solve(context, {
    from: { type: "root" },
    to: world(ending, yaw),
    apex: Math.max(height, ending.y - entry.root.y + 1e-3),
  });
  const sitting: IAutoMovieMotionHumanPosture = posed(entry, ending, SITTING);
  const sat: IAutoMovieVector3 = {
    ...ending,
    y: AutoMovieMotionHumanPose.rest(context, {
      posture: sitting,
      support: { type: "surface", under: ending },
    }),
  };
  const slide: number =
    wall === undefined
      ? 0
      : // Braked to half of gravity by the back's friction on the face.
        Math.sqrt(
          (2 * Math.max(0, ending.y - sat.y)) /
            (AutoMovieEngineGravity.STANDARD / 2),
        );

  const phases: IAutoMovieMotionHumanPhases<ThrownInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      names: wall === undefined ? { land: "stroke" } : { impact: "stroke" },
      phases: [
        {
          name: "windup",
          length: { type: "range", range: WINDUP },
          fixed: true,
          event: false,
        },
        { name: "takeoff", length: solved.seconds, fixed: true },
        ...(wall === undefined
          ? []
          : [{ name: "impact" as const, length: slide, fixed: true }]),
        { name: "land", length: hold, still: true },
      ],
    });
  const arrive: ThrownInstant = wall === undefined ? "land" : "impact";
  const shape: IShape = SHAPES[rig];
  const flying: IAutoMovieMotionHumanPosture = posed(entry, entry.root, {
    pitch: shape.pitch * size.value,
    joints: scaled(shape.joints, size.value),
  });
  const final: IAutoMovieMotionHumanPosture = wall === undefined ? lying : sitting;
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: arrive,
    parts: [
      AutoMovieMotionHumanAuthoring.part({
        variations: [size.use],
        contacts: [lie(phases, arrive, wall?.subject)],
        ...(wall === undefined ? { ends: { kind: "lying" as const } } : {}),
      }),
      ...(["left", "right"] as const).map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart =>
          AutoMovieMotionHumanFoot.plant(context, {
            phases,
            side,
            target: { type: "surface", under: foot(context, side) },
            from: "start",
            to: "takeoff",
          }),
      ),
      AutoMovieMotionHumanFlight.arc(context, {
        phases,
        from: "takeoff",
        to: arrive,
        velocity: solved.velocity,
      }),
      // The trunk and limbs: into the rig's shape, over onto the back in
      // flight, and down the wall into the sit when a wall stops it.
      AutoMovieMotionHumanPose.keys(context, {
        phases,
        channels: ["trunk", "head", "leftLeg", "rightLeg", "leftArm", "rightArm"],
        keys: [
          { at: "start", posture: { ...entry, limbs: {} } },
          { at: "takeoff", posture: flying },
          { at: arrive, posture: lying },
          ...(wall === undefined
            ? []
            : [{ at: "land" as const, posture: sitting }]),
          ...(hold > 0 ? [{ at: "end" as const, posture: final }] : []),
        ],
      }),
      // The root after the flight: down the wall into the sit, then held.
      ...(wall === undefined && hold === 0
        ? []
        : [
            AutoMovieMotionHumanPose.root(context, {
              phases,
              frame: "world",
              keys: [
                { at: arrive, root: { position: ending, rotation: yaw } },
                ...(wall === undefined
                  ? []
                  : [{ at: "land" as const, root: { position: sat, rotation: yaw } }]),
                ...(hold > 0
                  ? [
                      {
                        at: "end" as const,
                        root: { position: wall === undefined ? ending : sat, rotation: yaw },
                      },
                    ]
                  : []),
              ],
            }),
          ]),
    ],
  };
}

/*
 * The level direction the body travels: away from the source for a blast,
 * toward it for a jerk-back.
 */
function direction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrown.IParams>,
  rig: IAutoMovieMotionHumanThrown.Rig,
): IAutoMovieVector3 {
  const source: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: AutoMovieMotionHumanFrame.of(context, { target: context.params.target }),
    seconds: 0,
  }).position;
  const root: IAutoMovieVector3 = context.entry.posture.root;
  const away: IAutoMovieVector3 = { x: root.x - source.x, y: 0, z: root.z - source.z };
  const level: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(away) < 1e-9
      ? AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, context.entry.posture.yaw),
          { x: 0, y: 0, z: -1 },
        )
      : AutoMovieEngineVector3.normalize(away);
  return rig === "blast" ? level : AutoMovieEngineVector3.scale(level, -1);
}

/*
 * The wall the flight meets, when one is named across the path short of the
 * travel: how far along the travel the back meets its face, and the wall's
 * subject when it is a prop.
 */
function struck(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrown.IParams>,
  travel: IAutoMovieVector3,
  back: number,
  distance: number,
): IWall | undefined {
  const named: IAutoMovieMotionHumanThrown.IParams["wall"] = context.params.wall;
  if (named === undefined) return undefined;
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: AutoMovieMotionHumanFrame.of(context, { target: named }),
    seconds: 0,
  });
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const closing: number = AutoMovieEngineVector3.dot(travel, normal);
  if (closing >= 0) return undefined;
  const gap: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(context.entry.posture.root, frame.position),
    normal,
  );
  const along: number = Math.max(0, (gap - back) / -closing);
  if (along >= distance) return undefined;
  return {
    along,
    ...(named.kind === "prop" ? { subject: named.subject } : {}),
  };
}

/*
 * A posture of the entry's at a world place with another attitude's pitch
 * and roll and other joints, no limb goals.
 */
function posed(
  entry: IAutoMovieMotionHumanPosture,
  at: IAutoMovieVector3,
  shape: { pitch: number; roll?: number; joints: IAutoMovieMotionHumanJoints.Angles },
): IAutoMovieMotionHumanPosture {
  return {
    ...entry,
    root: at,
    pitch: shape.pitch,
    roll: shape.roll ?? 0,
    joints: shape.joints,
    limbs: {},
  };
}

/*
 * A shape's angles scaled by a share.
 */
function scaled(
  joints: IAutoMovieMotionHumanJoints.Angles,
  share: number,
): IAutoMovieMotionHumanJoints.Angles {
  const out: IAutoMovieMotionHumanJoints.Angles = {};
  for (const [bone, angles] of Object.entries(joints) as [
    keyof IAutoMovieMotionHumanJoints.Angles,
    readonly [number, number, number],
  ][])
    out[bone] = [angles[0] * share, angles[1] * share, angles[2] * share];
  return out;
}

/*
 * A world frame at a point, turned by a rotation.
 */
function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"],
): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation } };
}

/*
 * The floor under a foot as the entry plants it.
 */
function foot(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrown.IParams>,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  return AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: `${side}Foot` },
    seconds: 0,
  }).position;
}

/*
 * The back's support from the arrival on: the floor it lies on, or the wall
 * it struck.
 */
function lie(
  phases: IAutoMovieMotionHumanPhases<ThrownInstant>,
  arrive: ThrownInstant,
  wall: string | undefined,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: "back",
    kind: "lie",
    from: phases.at(arrive) / phases.duration,
    to: 1,
    support: wall === undefined ? { kind: "ground" } : { kind: "prop", subject: wall },
  };
}

/*
 * A take-off or rest shape: the trunk's pitch and the clinical angles,
 * degrees.
 */
interface IShape {
  pitch: number;
  joints: IAutoMovieMotionHumanJoints.Angles;
}

/*
 * Where a named wall stops the flight.
 */
interface IWall {
  /** Metres along the travel at which the back meets the wall's face. */
  along: number;

  /** The wall's subject when it is a prop. */
  subject?: string;
}

/*
 * The throw's instants.
 */
type ThrownInstant =
  | "start"
  | "windup"
  | "takeoff"
  | "impact"
  | "land"
  | "stroke"
  | "end";
