import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IRifleWieldKey } from "./IRifleWieldKey";
import { RIFLE_BLADED_YAW } from "./RIFLE_BLADED_YAW";
import { mirrorRiflePose } from "./mirrorRiflePose";
import { rifleShoulderFrame } from "./rifleShoulderFrame";
import { validateRifleAffordances } from "./validateRifleAffordances";

/**
 * Prepare a two-handed percussion-rifle drill act over the entered base
 * (standing or kneeling), blading the upper body toward the shooting side and
 * coordinating the trigger hand on `grip` with the support hand cradling the
 * underside of `foreEnd`.
 *
 * Composes only public authoring commands (`Base.entered`, `Trunk.turn`,
 * `Reach.arm`, `Custody.prepareCarry`, `Authoring.prepareResult`).
 */
export function prepareRifleWield<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext<{
    rifle: string;
    hand?: AutoMovieHumanSide;
    target?: IAutoMovieMotionTarget;
  }>,
  phases: IAutoMovieMotionHumanPhases<Instant | "start" | "end">,
  decisive: Instant,
  keys: readonly [IRifleWieldKey<Instant>, ...IRifleWieldKey<Instant>[]],
  warnings: readonly IAutoMovieMotionError[] | undefined,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const rifle: string = context.params.rifle;
  const hand: AutoMovieHumanSide = context.params.hand ?? "right";
  const other: AutoMovieHumanSide = hand === "right" ? "left" : "right";

  const checked: ReturnType<typeof validateRifleAffordances> =
    validateRifleAffordances(context, rifle);
  if (!checked.success) return withContactWarnings(checked, { warnings });

  const otherHeld: string | undefined = context.entry.holds[other];
  if (otherHeld !== undefined && otherHeld !== rifle) {
    return withContactWarnings(
      refuseHumanMotion(
        {
          kind: "affordance",
          axis: "hand",
          value: otherHeld,
          reason: `the ${other} support hand already holds "${otherHeld}" instead of being free for "${rifle}"`,
          fix: `free the ${other} hand or hold "${rifle}" before performing two-handed rifle drill`,
        },
        context.offset,
      ),
      { warnings },
      checked,
    );
  }

  // Read the fore-stock balance-point support distance along the butt -> muzzle
  // axis from the rifle archetype's declared affordances: at the rear of
  // `foreEnd` or the historical balance point 14 cm ahead of `grip` (Hardee
  // 1855, School of the Soldier, "Aim"), whichever lies nearer the breech so
  // every adult body reaches comfortably without trunk over-hinging.
  const affordances: readonly IAutoMovieAffordance[] =
    checked.value.prop.affordances ?? [];
  const buttAff: IAutoMovieAffordance = affordances.find(
    (item: IAutoMovieAffordance): boolean => item.id === "butt",
  )!;
  const gripAff: IAutoMovieAffordance = affordances.find(
    (item: IAutoMovieAffordance): boolean => item.id === "grip",
  )!;
  const muzzleAff: IAutoMovieAffordance = affordances.find(
    (item: IAutoMovieAffordance): boolean => item.id === "muzzle",
  )!;
  const foreEndAff: IAutoMovieAffordance = affordances.find(
    (item: IAutoMovieAffordance): boolean => item.id === "foreEnd",
  )!;
  const barrelAxis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(
      muzzleAff.frame.translation,
      buttAff.frame.translation,
    ),
  );
  const gripAlong: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(
      gripAff.frame.translation,
      buttAff.frame.translation,
    ),
    barrelAxis,
  );
  const foreEndRear: number =
    AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(
        foreEndAff.frame.translation,
        buttAff.frame.translation,
      ),
      barrelAxis,
    ) -
    (foreEndAff.length ?? 0) / 2;
  const foreEndOffsetAlong: number = Math.min(foreEndRear, gripAlong + 0.14);

  const basePart: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const baseWarnings: IAutoMovieMotionError[] = [
    ...(warnings ?? []),
    ...(checked.warnings ?? []),
  ];

  // Blade the torso into the shooting stance once, keeping any twist already
  // established by an earlier drill step (`makeReady` -> `presentRifle` -> `fireRifle`).
  const targetTwist: number =
    hand === "right" ? -RIFLE_BLADED_YAW : RIFLE_BLADED_YAW;
  const openingTwist: number =
    (context.entry.posture.joints.spine?.[2] ?? 0) +
    (context.entry.posture.joints.chest?.[2] ?? 0);
  const deltaTwist: number = targetTwist - openingTwist;
  const firstKeyTime: number = phases.time(keys[0].time);
  const trunkParts: IAutoMovieMotionHumanPreparedPart[] = [];
  if (Math.abs(deltaTwist) > 1) {
    const turn: ReturnType<typeof AutoMovieMotionHumanTrunk.turn> =
      AutoMovieMotionHumanTrunk.turn(
        AutoMovieMotionHumanAuthoring.over(context, [basePart]),
        {
          phases,
          start: "start",
          end: "end",
          rise: firstKeyTime,
          fall: 0,
          by: { type: "yaw", degrees: deltaTwist },
          righting: true,
        },
      );
    if (!turn.success)
      return withContactWarnings(turn, { warnings: baseWarnings });
    if (turn.warnings !== undefined) baseWarnings.push(...turn.warnings);
    trunkParts.push(turn.value);
  }

  const overTrunk: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [basePart, ...trunkParts]);

  const aimed: ReturnType<typeof rifleShoulderFrame> = rifleShoulderFrame(
    overTrunk,
    hand,
    context.params.target,
  );
  if (!aimed.success)
    return withContactWarnings(aimed, { warnings: baseWarnings });
  if (aimed.warnings !== undefined) baseWarnings.push(...aimed.warnings);
  const frame: IAutoMovieMotionFrameTarget = aimed.value;

  // Lay the rifle's `butt` at the shoulder-pocket target and align its
  // `butt -> muzzle` bore line onto target `+Z`, leaving axial wrist roll
  // to the arm's natural joint freedom (matching `AutoMovieMotionHumanFirearm`).
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: rifle,
    site: "butt",
    axis: { from: "butt", to: "muzzle" },
  };
  const mirroredKeys: readonly {
    time: Instant | "end";
    pose: IAutoMovieRigidTransform;
  }[] = keys.map(({ time, pose }: IRifleWieldKey<Instant>) => ({
    time,
    pose: mirrorRiflePose(pose, hand),
  }));

  const stages: IAutoMovieMotionHumanReach.IStage<Instant | "start" | "end">[] =
    mirroredKeys.map(
      ({
        time,
        pose,
      }): IAutoMovieMotionHumanReach.IStage<Instant | "start" | "end"> => ({
        type: "goal",
        goal: {
          effector,
          target: { type: "offset", of: frame, transform: pose },
          align: "frame",
          track: "frozen",
        },
        start: time,
      }),
    );

  const lead: ReturnType<typeof AutoMovieMotionHumanReach.arm> =
    AutoMovieMotionHumanReach.arm(overTrunk, {
      phases,
      side: hand,
      stages,
    });
  if (!lead.success)
    return withContactWarnings(lead, { warnings: baseWarnings });
  if (lead.warnings !== undefined) baseWarnings.push(...lead.warnings);

  const supportAlreadyHeld: boolean = otherHeld === rifle;
  const carry: ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry> =
    AutoMovieMotionHumanCustody.prepareCarry(context, {
      phases,
      prop: rifle,
      sides: supportAlreadyHeld ? [hand, other] : [hand],
      start: "start",
      end: "end",
    });
  if (!carry.success)
    return withContactWarnings(carry, { warnings: baseWarnings });
  if (carry.warnings !== undefined) baseWarnings.push(...carry.warnings);

  // Place the support palm on the underside of `foreEnd` in the exact same
  // shoulder-aimed key poses as the lead hand (+Z along the barrel, +Y down
  // out of the fore-end underside so `align: "contact"` turns the palm upward).
  const supportStages: IAutoMovieMotionHumanReach.IStage<
    Instant | "start" | "end"
  >[] = supportAlreadyHeld
    ? stages
    : mirroredKeys.map(
        ({
          time,
          pose,
        }): IAutoMovieMotionHumanReach.IStage<Instant | "start" | "end"> => {
          const foreEndPos: IAutoMovieVector3 = AutoMovieCoreVector3.add(
            pose.position,
            AutoMovieCoreQuaternion.rotateVector(pose.rotation, {
              x: 0,
              y: 0.02,
              z: foreEndOffsetAlong,
            }),
          );
          return {
            type: "goal",
            goal: {
              effector: { type: "hand", side: other, surface: "palm" },
              target: {
                type: "offset",
                of: frame,
                transform: { position: foreEndPos, rotation: pose.rotation },
              },
              align: "contact",
              track: "frozen",
            },
            start: time,
          };
        },
      );

  const support: ReturnType<typeof AutoMovieMotionHumanReach.arm> =
    AutoMovieMotionHumanReach.arm(overTrunk, {
      phases,
      side: other,
      ...(supportAlreadyHeld ? {} : { shape: "fist" as const }),
      stages: supportStages,
    });
  if (!support.success)
    return withContactWarnings(support, { warnings: baseWarnings });
  if (support.warnings !== undefined) baseWarnings.push(...support.warnings);

  const bracePart: IAutoMovieMotionHumanPreparedPart | undefined =
    supportAlreadyHeld
      ? undefined
      : prepareHumanPart({
          contacts: [
            {
              part: `${other}Hand`,
              kind: "grip",
              start: phases.end > 0 ? firstKeyTime / phases.end : 0,
              end: 1,
              support: { kind: "prop", subject: rifle, carries: false },
            },
          ],
        });

  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base:
      baseWarnings.length === 0
        ? basePart
        : { success: true, value: basePart, warnings: baseWarnings },
    parts: [
      ...trunkParts,
      lead.value,
      support.value,
      carry.value,
      ...(bracePart === undefined ? [] : [bracePart]),
    ],
    decisive,
    yields: ["head"],
    interrupts: defineHumanCuts({
      rows: [
        {
          target: "any",
          window: { start: 1, end: 1 },
          keep: ["stanceFoot", "grip"],
        },
      ],
    }),
  });
}
