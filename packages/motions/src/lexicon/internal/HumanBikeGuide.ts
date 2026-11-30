import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBikeGuide,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArm } from "../../compose/internal/AutoMovieMotionHumanArm";
import { AutoMovieMotionHumanArmTarget } from "../../compose/internal/AutoMovieMotionHumanArmTarget";
import { AutoMovieMotionHumanLeg } from "../../compose/internal/AutoMovieMotionHumanLeg";
import { AutoMovieMotionHumanTarget } from "../../compose/internal/AutoMovieMotionHumanTarget";
import { courseArmGoal } from "../../compose/internal/courseArmGoal";
import { motionPrepared } from "../../compose/internal/motionPrepared";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBoneGroups } from "../../posture/internal/HumanBoneGroups";
import { HumanColliders } from "../../posture/internal/HumanColliders";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AquaticProp } from "../../sport/internal/AquaticProp";
import { HumanBikeGuideData } from "./HumanBikeGuideData";
import { HumanBikeGuideHeading } from "./HumanBikeGuideHeading";
import { HumanBikeGuidePath } from "./HumanBikeGuidePath";
import { HumanBikeGuidePlace } from "./HumanBikeGuidePlace";
import { HumanBikeGuidePrint } from "./HumanBikeGuidePrint";
import type { IHumanBikeGuidePrint } from "./IHumanBikeGuidePrint";

/*
 * Wheel a bicycle by hand beside it, as a triathlete does through the
 * transition lane. The scene's course rolls the bicycle, with any stop it
 * makes. The athlete walks it with two hands, as a bicycle is walked: the
 * walking side's hand holds that side's handlebar grip and the hand nearer the
 * bicycle lies flat on the saddle's nose, so the body stands beside the
 * frame's middle and neither arm reaches across it. The station is read off
 * the body and the bicycle. Across, the body's inner side, read on its pelvis
 * and thigh colliders, stands half the saddle's width out from the saddle's
 * middle. Along, each hand reaches as far from its shoulder as the other. The
 * root then follows the bicycle's frame at that station. The path is stepped
 * run by run between the bicycle's stops, each run closed with the feet
 * together. Steps are laid along the root's path: a normal walking step of 0.41
 * stature, lengthened to keep a running cadence where the bicycle is faster at
 * the step's start, then a closing step that brings the feet together where the
 * bicycle stops. A foot lands when the root has come half a step short of its
 * print and swings for at most the swing time before that, after the other foot
 * has landed, so a foot stays planted while the bicycle pauses. The pelvis
 * lowers only as far as the longer leg needs to reach its foot.
 *
 * Events: `take` when the hands close on the grip and the saddle, `step{k}` at
 * each landing and `release` at the end.
 */
export const HumanBikeGuide: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBikeGuide> =
  {
    name: "bikeGuide",
    interrupts: {},
    yields: [],
    plan: planHumanBikeGuide,
  };

/*
 * Plan `HumanBikeGuide`'s two-hand wheeling: the station beside the frame's
 * middle read off the body and the bicycle, the steps along the bicycle's
 * course, and each arm coursed from the entered arm to its hold, the grip's
 * first. A bicycle that names no seat, or a duration within the reach to the
 * holds, is refused.
 */
function planHumanBikeGuide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBikeGuide>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params, start }: typeof context = context;
  const duration: number = params.duration;
  if (duration <= HumanBikeGuideData.REACH)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: duration,
      feasible: {
        kind: "range",
        minimum: HumanBikeGuideData.REACH,
        maximum: null,
        unit: "s",
      },
      reason: "wheeling the bicycle lasts longer than the reach to its grip",
      fix: `give more than ${HumanBikeGuideData.REACH} seconds`,
    });
  if (entry.base.kind !== "standing")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entry.base.kind,
      feasible: { kind: "alternatives", values: ["standing"] },
      reason: "wheeling a bicycle starts on the feet beside it",
      fix: "stand or run to the bicycle first",
    });
  const side: AutoMovieHumanSide = params.side ?? "left";
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const grip: string = `${side}Grip`;
  const bicycle: IAutoMovieMotionHumanPropReader = context.prop(params.on);
  AquaticProp.at(bicycle, start).require(grip, "handle");

  // The entered root, held in the bicycle's frame, rides along its path.
  const origin: IAutoMovieRigidTransform = bicycle.frame(start);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    origin.rotation,
  );
  const entered: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(entry.posture.root, origin.position),
  );

  // The athlete moves from the entered place to the guiding station and
  // keeps it there. Walking a bicycle beside it, the walking side's hand holds
  // that side's grip and the hand nearer the bicycle holds the saddle, so the
  // body stands beside the frame's middle, between the two.
  // - Across: the body's inner side stands at the saddle's own half width
  //   from its middle, read on the entered body's pelvis and thighs.
  // - Along: each hand reaches as far from its shoulder as the other, read on
  //   the entered shoulders at that height and across.
  // Whether the arms reach is the arm course's to judge.
  const handle: IAutoMovieVector3 = (bicycle.prop.affordances ?? []).find(
    (a: IAutoMovieAffordance): boolean => a.id === grip,
  )!.frame.translation;
  const saddle: IAutoMovieAffordance | undefined = (
    bicycle.prop.affordances ?? []
  ).find((a: IAutoMovieAffordance): boolean => a.kind === "seat");
  if (saddle === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: params.on,
      feasible: null,
      reason: "wheeling a bicycle holds its saddle, and it names no seat",
      fix: "wheel a bicycle with a saddle seat affordance",
    });
  const outward: number = Math.sign(handle.x || (side === "left" ? 1 : -1));
  const posed: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    entry.pose,
  );
  // An entered bone's place from the entered root, in the bicycle's frame.
  function enteredOffset(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(
          posed.get(bone)!.worldPosition,
          origin.position,
        ),
      ),
      entered,
    );
  }
  const sideways: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    origin.rotation,
    { x: outward, y: 0, z: 0 },
  );
  const pelvisPoint: IAutoMovieVector3 = posed.get("hips")!.worldPosition;
  const inner: IAutoMovieMotionHumanColliders.IHit | undefined =
    HumanColliders.cast(
      body,
      new Map(
        HumanBikeGuideData.FLANK.map(
          (
            bone: AutoMovieHumanoidBone,
          ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [
            bone,
            posed.get(bone)!,
          ],
        ),
      ),
      AutoMovieEngineVector3.addScaled(
        pelvisPoint,
        sideways,
        -body.measure.stature,
      ),
      sideways,
      body.measure.stature,
    );
  if (inner === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: params.on,
      feasible: null,
      reason:
        "the athlete's pelvis has no collider to stand it beside the frame",
      fix: "wheel the bicycle with a body that has colliders",
    });
  // How far the body's inner side lies from its root, across.
  const flank: number =
    outward *
    (entered.x -
      AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(inner.point, origin.position),
      ).x);
  const stationX: number =
    saddle.frame.translation.x + outward * ((saddle.width ?? 0) / 2 + flank);
  const gripShoulder: IAutoMovieVector3 = enteredOffset(`${side}UpperArm`);
  const saddleShoulder: IAutoMovieVector3 = enteredOffset(`${other}UpperArm`);
  const seat: IAutoMovieVector3 = saddle.frame.translation;
  // Squared reach across and up, then the along place that equals them:
  // (g - z)^2 + gripSquare = (s - z)^2 + saddleSquare, linear in z.
  const gripSquare: number =
    (handle.x - stationX - gripShoulder.x) ** 2 +
    (handle.y - entered.y - gripShoulder.y) ** 2;
  const saddleSquare: number =
    (seat.x - stationX - saddleShoulder.x) ** 2 +
    (seat.y - entered.y - saddleShoulder.y) ** 2;
  const g: number = handle.z - gripShoulder.z;
  const s: number = seat.z - saddleShoulder.z;
  const station: IAutoMovieVector3 = {
    x: stationX,
    y: entered.y,
    z: (g * g + gripSquare - s * s - saddleSquare) / (2 * (g - s)),
  };
  function held(t: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.lerp(
      entered,
      station,
      AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(1, t / HumanBikeGuideData.ADJUST),
      ),
    );
  }
  const heading0: number = HumanBikeGuideHeading(origin.rotation);
  const path: HumanBikeGuidePath.IPath = {
    times: [],
    distances: [],
    points: [],
    turns: [],
  };
  const count: number = Math.ceil(duration * HumanBikeGuideData.RATE);
  for (let i: number = 0; i <= count; ++i) {
    const t: number = (duration * i) / count;
    const frame: IAutoMovieRigidTransform = bicycle.frame(start + t);
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, held(t)),
    );
    const last: IAutoMovieVector3 | undefined = path.points.at(-1);
    path.times.push(t);
    path.points.push(point);
    path.turns.push(HumanBikeGuideHeading(frame.rotation) - heading0);
    path.distances.push(
      last === undefined
        ? 0
        : path.distances.at(-1)! +
            Math.hypot(point.x - last.x, point.z - last.z),
    );
  }

  // The path moves in runs between the stops the bicycle makes; each run
  // is stepped on its own and closed with the feet together, so a foot
  // never stands left behind through a stop.
  const runs: readonly number[] = HumanBikeGuidePath.stops(path);
  const steps: HumanBikeGuidePath.IStep[] = [];
  let from: number = 0;
  for (const end of runs) {
    if (end - from > 1e-3)
      steps.push(
        ...HumanBikeGuidePath.run(path, from, end, body.measure.stature),
      );
    from = end;
  }

  // Footprints: the entered feet, then alternate prints along the path,
  // the far foot first.
  const enteredBones: ReturnType<typeof poseBones> = poseBones(
    body,
    entry.pose,
    undefined,
    new Set(["hips"]),
  );
  const hips: number = enteredBones.get("hips")!.worldPosition.y;
  const reach: Record<AutoMovieHumanSide, number> = {
    left: hips - entry.feet.left.ankle.y,
    right: hips - entry.feet.right.ankle.y,
  };
  const prints: Record<AutoMovieHumanSide, IHumanBikeGuidePrint[]> = {
    left: [
      HumanBikeGuidePrint(0, entry.feet.left.ankle, entry.feet.left.rotation),
    ],
    right: [
      HumanBikeGuidePrint(0, entry.feet.right.ankle, entry.feet.right.rotation),
    ],
  };
  const events: IAutoMovieMotionEvent[] = [
    { name: "take", share: HumanBikeGuideData.REACH / duration },
  ];
  let previous: number = 0;
  steps.forEach((step: HumanBikeGuidePath.IStep, k: number): void => {
    const foot: AutoMovieHumanSide = k % 2 === 0 ? other : side;
    const land: number = Math.max(previous, step.land);
    const before: IHumanBikeGuidePrint = prints[foot].at(-1)!;
    before.lift = Math.max(
      previous,
      before.land,
      land - HumanBikeGuidePath.SWING,
    );
    const index: number = HumanBikeGuidePath.indexAt(path, step.at);
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      UP,
      path.turns[index]!,
    );
    const entered: IAutoMovieVector3 = entry.feet[foot].ankle;
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn,
      AutoMovieEngineVector3.subtract(entered, entry.posture.root),
    );
    prints[foot].push(
      HumanBikeGuidePrint(
        land,
        {
          x: path.points[index]!.x + offset.x,
          y: entered.y,
          z: path.points[index]!.z + offset.z,
        },
        AutoMovieEngineQuaternion.multiply(turn, entry.feet[foot].rotation),
      ),
    );
    events.push({ name: `step${k + 1}`, share: land / duration });
    previous = land;
  });
  events.push({ name: "release", share: 1 });
  events.sort(
    (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
      a.share - b.share,
  );

  // Each print bears from its landing to its lift.
  const contacts: IAutoMovieMotionHumanContactWindow[] = [side, other].map(
    (hand: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
      part: `${hand}Hand`,
      kind: "grip",
      from: HumanBikeGuideData.REACH / duration,
      to: 1,
      support: { kind: "prop", subject: params.on, carries: false },
    }),
  );
  for (const foot of ["left", "right"] as const)
    for (const one of prints[foot])
      contacts.push({
        part: `${foot}Foot`,
        kind: "plant",
        from: one.land / duration,
        to: one.lift / duration,
        support: { kind: "ground" },
      });

  // The sole ball in each foot's frame, the axis the heel rises about.
  const balls: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: HumanFoot.offset(body, "left", "ball"),
    right: HumanFoot.offset(body, "right", "ball"),
  };

  // Each hand's hold rides the athlete's own pelvis: its place on the
  // bicycle is read once, where the hand takes it, and kept in the pelvis
  // frame, so the hand goes with the walk without reading the bicycle at a
  // later second. Both are solved when the plan is prepared, on the bicycle
  // as the placed performance shows it: the walking side's hand on its grip,
  // and the hand nearer the bicycle flat on the saddle's top at its nose,
  // the fingers toward the bars.
  function holding(
    world: (
      at: IAutoMovieMotionHumanPosture,
      rig: AquaticProp.IContacts,
    ) => IAutoMovieHumanLimbGoal,
  ): motionPrepared.IValue<IAutoMovieHumanLimbGoal> {
    return motionPrepared((): IAutoMovieHumanLimbGoal => {
      const at: IAutoMovieMotionHumanPosture = bodyAt(HumanBikeGuideData.REACH);
      const goal: IAutoMovieHumanLimbGoal = world(
        at,
        AquaticProp.at(bicycle, start + HumanBikeGuideData.REACH),
      );
      const pelvis: IAutoMovieResolvedBone = pelvisAt(at).get("hips")!;
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        pelvis.worldRotation,
      );
      function local(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, pelvis.worldPosition),
        );
      }
      return {
        ...goal,
        on: "hips",
        point: local(goal.point),
        bend: local(goal.bend),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, goal.rotation!),
      };
    });
  }
  const handleGrip: AquaticProp.IGrip = AquaticProp.prepareGrip(body, side);
  const taken: motionPrepared.IValue<IAutoMovieHumanLimbGoal> = holding(
    (
      at: IAutoMovieMotionHumanPosture,
      rig: AquaticProp.IContacts,
    ): IAutoMovieHumanLimbGoal =>
      handleGrip.hold(at, rig.require(grip, "handle").world),
  );
  const rested: motionPrepared.IValue<IAutoMovieHumanLimbGoal> = holding(
    (
      at: IAutoMovieMotionHumanPosture,
      rig: AquaticProp.IContacts,
    ): IAutoMovieHumanLimbGoal => {
      const top: AquaticProp.IContact = rig.require(saddle.id, "seat");
      return AutoMovieMotionHumanArmTarget.goal(
        body,
        other,
        AutoMovieMotionHumanTarget.hand(
          body,
          at,
          other,
          {
            point: top.world.translation,
            normal: AutoMovieEngineQuaternion.rotateVector(
              top.world.rotation,
              UP,
            ),
          },
          {
            surface: "palm",
            shape: "flat",
            forward: AutoMovieEngineQuaternion.rotateVector(
              top.world.rotation,
              FORWARD,
            ),
          },
        ),
      );
    },
  );
  // The body at a second, without the near arm's goal.
  function bodyAt(seconds: number): IAutoMovieMotionHumanPosture {
    const t: number = Math.max(0, Math.min(duration, seconds));
    const frame: IAutoMovieRigidTransform = bicycle.frame(start + t);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, held(t)),
    );
    const turn: number = HumanBikeGuideHeading(frame.rotation) - heading0;
    const feet: Record<AutoMovieHumanSide, IHumanBikeGuidePrint> = {
      left: HumanBikeGuidePlace(prints.left, t, balls.left),
      right: HumanBikeGuidePlace(prints.right, t, balls.right),
    };

    // Lower the pelvis only as far as a leg must to reach a foot that
    // has left its place under the hip, no farther than it stood.
    let drop: number = 0;
    const spin: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      UP,
      turn,
    );
    for (const foot of ["left", "right"] as const) {
      const ankle: IAutoMovieVector3 = feet[foot].ankle;
      const under: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        along,
        AutoMovieEngineQuaternion.rotateVector(
          spin,
          AutoMovieEngineVector3.subtract(
            entry.feet[foot].ankle,
            entry.posture.root,
          ),
        ),
      );
      const across: number = Math.hypot(ankle.x - under.x, ankle.z - under.z);
      const height: number = hips - ankle.y;
      drop = Math.max(
        drop,
        height - Math.sqrt(Math.max(0, reach[foot] ** 2 - across * across)),
      );
    }
    const posture: IAutoMovieMotionHumanPosture = {
      ...entry.posture,
      root: { x: along.x, y: entry.posture.root.y - drop, z: along.z },
      yaw: entry.posture.yaw + turn,
      limbs: { ...entry.posture.limbs },
    };
    for (const foot of ["left", "right"] as const) {
      const now: IHumanBikeGuidePrint = feet[foot];
      posture.limbs[`${foot}Leg`] = {
        ...AutoMovieMotionHumanLeg.goal(
          body,
          posture,
          foot,
          { ankle: now.ankle, rotation: now.rotation },
          now.lift >= t && now.land <= t,
        ),
        planted: now.lift >= t && now.land <= t,
      };
    }

    return posture;
  }
  const plan: IAutoMovieMotionHumanActionPlan = {
    duration,
    events,
    contacts,
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = bodyAt(seconds);
      posture.limbs[`${side}Arm`] = taken.read();
      posture.limbs[`${other}Arm`] = rested.read();
      posture.joints = { ...posture.joints, ...HumanHand.shape(other, "flat") };
      return posture;
    },
    prepare: (): void => {
      taken.prepare();
      rested.prepare();
    },
  };
  function pelvisAt(
    posture: IAutoMovieMotionHumanPosture,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return poseBones(
      body,
      resolveHumanPosture(body, posture),
      undefined,
      HumanBoneGroups.HIPS,
    );
  }

  // Each arm reaches from the entered arm to its hold by `REACH` and holds
  // it as one admitted course (`courseArmGoal`), the grip's first.
  return [side, other].reduce(
    (
      laid: IAutoMovieMotionHumanActionPlan,
      hand: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanActionPlan =>
      courseArmGoal({
        context,
        plan: laid,
        side: hand,
        rest: AutoMovieMotionHumanArm.angles(entry.pose, hand),
        span: {
          start: 0,
          ready: HumanBikeGuideData.REACH,
          relax: duration,
          end: duration,
        },
      }),
    plan,
  );
}

/*
 * The world up axis, and a contact frame's own up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * A contact frame's forward, toward a bicycle's bars on its saddle.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
