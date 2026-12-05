import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { exerciseKeyStanding } from "../exercise-keys/exerciseKeyStanding";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanShapeBlend } from "../pose-shape-blend/prepareHumanShapeBlend";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { IAquaticPaddleCraftStroke } from "./IAquaticPaddleCraftStroke";
import { bindAquaticPaddleCraft } from "./bindAquaticPaddleCraft";
import type { Context as AquaticPostureContext } from "../aquatic-support/aquatic-posture/Context";
import type { IHull as IAquaticCrewHull } from "../aquatic-support/aquatic-crew/IHull";
import { bind as aquaticCrewBind } from "../aquatic-support/aquatic-crew/bind";
import { prepareDirection } from "../aquatic-support/aquatic-crew/prepareDirection";
import { prepareKey as aquaticPosturePrepareKey } from "../aquatic-support/aquatic-posture/prepareKey";
import { prepareSpan as aquaticCrewPrepareSpan } from "../aquatic-support/aquatic-crew/prepareSpan";
import { prepareApply as aquaticCrewPrepareApply } from "../aquatic-support/aquatic-crew/prepareApply";
import { bear as aquaticCrewBear } from "../aquatic-support/aquatic-crew/bear";
import { grips as aquaticCrewGrips } from "../aquatic-support/aquatic-crew/grips";
import { markers as aquaticPostureMarkers } from "../aquatic-support/aquatic-posture/markers";

/**
 * Loaded drive and airborne recovery for rowing and racing paddle strokes.
 * Double-scull landmarks follow Cuijpers et al. at 26 strokes/min
 * (doi:10.1111/sms.12800, corrected by doi:10.1111/sms.13507). Paddle support
 * roles follow the ICF Canoe Sprint Coaching Manual and PMCID PMC8539159.
 */
export function planAquaticPaddle(
  context: AquaticPostureContext,
  kind: Stroke,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params } = context;
  const hull: IAquaticCrewHull = aquaticCrewBind(context);
  const scull: boolean = kind === "doubleScull";
  const canoe: boolean = kind === "canoeStroke";
  const staticSide: AutoMovieHumanSide = params.side ?? "right";
  const actual: IAquaticPaddleCraftStroke | undefined =
    scull || params.prop === undefined
      ? undefined
      : bindAquaticPaddleCraft(
          context,
          hull.id,
          params.prop,
          canoe,
          staticSide,
        );
  const period: number = scull ? 60 / 26 : 1.24;
  const lead: number = actual?.lead ?? 0;
  const duration: number = lead + period * 3;
  const offset: number = (params.ratio ?? 0) % 1;
  const extraction: number = scull ? 0.44 : 0.49;
  const size: number = body.measure.stature;
  const direct: ReturnType<typeof prepareDirection> =
    prepareDirection(context, hull);
  const rail: ReturnType<typeof scullRail> | undefined = scull
    ? scullRail(context, hull, direct)
    : undefined;
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry.posture);
  const exercise = prepareExerciseKeyFrom(body);
  const { share: jerk } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const switching: ReturnType<typeof aquaticCrewPrepareSpan> =
    aquaticCrewPrepareSpan(0.76, 1);
  const apply: ReturnType<typeof aquaticCrewPrepareApply> =
    aquaticCrewPrepareApply(context, hull);
  const seatsOrKnee: IAutoMovieMotionHumanContactWindow[] = canoe
    ? [
        aquaticCrewBear(
          hull.id,
          `${staticSide}LowerLeg`,
          "bear",
          0,
          1,
          staticSide === "left" ? "kneeLeft" : "kneeRight",
        ),
      ]
    : [aquaticCrewBear(hull.id, "seat", "seat", 0, 1)];
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...seatsOrKnee,
    // Both feet bear: the front sole, and behind a kneeling canoeist the
    // instep of the kneeling leg rests on the floor.
    ...(["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow =>
        aquaticCrewBear(hull.id, `${side}Foot`, "plant", 0, 1),
    ),
    ...(actual?.hands.map((window) => ({
      ...window,
      start: lead / duration,
    })) ?? aquaticCrewGrips(hull, params)),
  ];
  const events: IAutoMovieMotionEvent[] =
    lead > 0 ? [{ name: "paddleReady", time: lead }] : [];
  for (let i: number = 0; i <= 3; i++)
    for (const [name, phase] of [
      ["catch", 0],
      ["extract", extraction],
      ["clear", extraction + 0.11],
    ] as const) {
      const amount: number = i + phase - offset;
      const time: number = lead + amount * period;
      if (amount >= 0 && time < duration)
        events.push({ name: `${name}${i + 1}`, time });
    }
  events.push({ name: "relax", time: duration });
  const paddleMotionPlan: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events,
    contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      t = Math.max(0, Math.min(duration, t));
      const total: number = Math.max(0, t - lead) / period + offset;
      const cycle: number = Math.floor(total);
      const u: number = total - cycle;
      const drive: number =
        u <= extraction
          ? jerk(u / extraction)
          : 1 - jerk((u - extraction) / (1 - extraction));
      const airborne: number =
        u <= extraction
          ? 0
          : Math.sin((Math.PI * (u - extraction)) / (1 - extraction));
      const active: AutoMovieHumanSide =
        scull || canoe || cycle % 2 === 0
          ? staticSide
          : staticSide === "left"
            ? "right"
            : "left";
      const side: number = active === "left" ? 1 : -1;
      const lean: number = scull ? 25 - 39 * drive : 12 - 9 * drive;
      const leg: number = scull ? 109 - 85 * drive : 53 + 8 * drive;
      const pulling: IAutoMovieMotionHumanExerciseKey.ILimb = {
        shoulder: 78 - 104 * drive + 21 * airborne,
        raise: scull ? 32 : 30 + 40 * drive,
        elbow: 10 + 84 * drive,
        wrist: 5 - 22 * airborne,
      };
      const opposite: IAutoMovieMotionHumanExerciseKey.ILimb = scull
        ? pulling
        : {
            shoulder: 109 - 27 * drive + 10 * airborne,
            raise: 32 - 10 * drive,
            elbow: 64 - 24 * drive,
            wrist: 12,
          };
      function makeShape(
        hand: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanPosture {
        const sign: number = hand === "left" ? 1 : -1;
        return keyed(
          exercise(
            {
              pitch: scull ? 0 : lean,
              roll: scull ? 0 : sign * (canoe ? 6 : 3) * drive,
              spine: [
                scull ? 0.55 * lean : 8 - 6 * drive,
                0,
                scull ? 0 : sign * (30 - 54 * drive),
              ],
              chest: scull ? [0.45 * lean, 0, 0] : undefined,
              neck: -lean * 0.52,
            },
            {
              hip: canoe ? 42 : 71 - (scull ? 33 : 0) * drive,
              knee: leg,
              ankle: 5,
            },
            {
              ...(hand === "left" ? pulling : opposite),
              ...(canoe
                ? {
                    knee: staticSide === "left" ? 104 : 77,
                    hip: staticSide === "left" ? 9 : 77,
                  }
                : {}),
            },
            {
              ...(hand === "right" ? pulling : opposite),
              ...(canoe
                ? {
                    knee: staticSide === "right" ? 104 : 77,
                    hip: staticSide === "right" ? 9 : 77,
                  }
                : {}),
            },
          ),
        );
      }
      const current: IAutoMovieMotionHumanPosture = makeShape(active);
      const switched: number = kind === "kayakStroke" ? switching(u) : 0;
      const next: IAutoMovieMotionHumanPosture =
        switched > 0
          ? makeShape(active === "left" ? "right" : "left")
          : current;
      const shape: IAutoMovieMotionHumanPosture =
        switched === 0
          ? current
          : {
              ...current,
              roll: current.roll + (next.roll - current.roll) * switched,
              joints: prepareHumanShapeBlend(
                current.joints,
                next.joints,
              )(switched),
            };
      if (actual !== undefined) return actual.posture(shape, t);
      const slide: IAutoMovieVector3 =
        rail === undefined
          ? direct({
              x: canoe ? side * 0.027 * drive : 0,
              y: 0,
              z: size * 0.025 * drive,
            })
          : AutoMovieEngineVector3.scale(rail.travel, drive);
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        rail?.root ?? hull.root,
        slide,
      );
      return apply(
        t,
        shape,
        root,
        canoe && staticSide === "left" ? undefined : hull.feet.left,
        canoe && staticSide === "right" ? undefined : hull.feet.right,
        true,
      );
    },
  };
  // With a native paddle the hands hold its grips through the strokes:
  // both arms are laid as one trajectory on the one implement, each hand from
  // the entered arm to its grip by the paddle-ready instant, held with
  // branch and swivel continuity
  // (`trajectoryArmGoal`). The hands on the paddle are its grasp, not a
  // collision. Hands that hold the paddle from the start (no lead) begin
  // on their grips.
  if (actual === undefined) return paddleMotionPlan;
  const start: IAutoMoviePose =
    lead > 0
      ? context.entry.pose
      : prepareResolveHumanPosture(body)(paddleMotionPlan.posture(0)).pose;
  return trajectoryArmGoal({
    context,
    plan: paddleMotionPlan,
    side: "left",
    rest: prepareHumanArmAnglesAngles("left")(start),
    grasp: ["hand"],
    with: [
      {
        side: "right",
        rest: prepareHumanArmAnglesAngles("right")(start),
        grasp: ["hand"],
      },
    ],
    span: { start: 0, ready: lead, relax: duration, end: duration },
  });
}

/**
 * The record of `IScullRailResult`'s site.
 */
type IScullRailResult = {
  root: IAutoMovieVector3;
  travel: IAutoMovieVector3;
};

/**
 * Types of seated or kneeling paddle performance.
 */
type Stroke = "doubleScull" | "canoeStroke" | "kayakStroke";

/**
 * Keep the entered hip height on the rail and bound its rear travel by both
 * braced legs.
 */
function scullRail(
  context: AquaticPostureContext,
  hull: IAquaticCrewHull,
  direct: ReturnType<typeof prepareDirection>,
): IScullRailResult {
  const { body, entry } = context;
  const upright: IAutoMovieMotionHumanPosture = aquaticPosturePrepareKey(
    entry.posture,
  )(exerciseKeyStanding(body));
  const at: IAutoMovieResolvedBones = preparePoseBones(body, ["hips"])(
    entry.pose,
  );
  const nominal: IAutoMovieResolvedBones = aquaticPostureMarkers(body, [
    "hips",
    "leftUpperLeg",
    "rightUpperLeg",
  ])(upright);
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    at[AutoMovieEngineBoneIndex.hips]!.worldPosition,
    nominal[AutoMovieEngineBoneIndex.hips]!.worldPosition,
  );
  const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hull.root,
    AutoMovieEngineQuaternion.rotateVector(hull.inverse, offset),
  );
  const aft: IAutoMovieVector3 = direct({
    x: 0,
    y: 0,
    z: -1,
  });
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    ...aft,
    y: 0,
  });
  const { thigh, shank } = body.measure;
  const reachSquared: number = thigh ** 2 + shank ** 2 + 2 * thigh * shank;
  let distance: number = body.measure.stature * 0.18;
  for (const side of ["left", "right"] as const) {
    const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      nominal[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperLeg
          : AutoMovieEngineBoneIndex.rightUpperLeg
      ]!.worldPosition,
      offset,
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hull.inverse,
      AutoMovieEngineVector3.subtract(hip, hull.origin.position),
    );
    const leg: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      local,
      hull.feet[side],
    );
    const projected: number = AutoMovieEngineVector3.dot(leg, along);
    const lengthSquared: number = AutoMovieEngineVector3.dot(leg, leg);
    const discriminant: number =
      reachSquared - lengthSquared + projected ** 2;
    if (lengthSquared > reachSquared)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "footRest",
        value: hull.feet[side],
        reason: `the ${side} leg cannot reach its brace while the hips ride the seat rail`,
        fix: "stage the seat and both foot braces within the sculler's seated reach",
      });
    distance = Math.min(
      distance,
      Math.max(0, Math.sqrt(discriminant) - projected),
    );
  }
  return { root, travel: AutoMovieEngineVector3.scale(along, distance) };
}
