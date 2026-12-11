import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { frameBones as humanHandFrameBones } from "../hand-placement/human-hand/frameBones";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { preparePoint as humanHandPreparePoint } from "../hand-placement/human-hand/preparePoint";
import {
  preparePlaceHumanHandSurface,
} from "../hand-placement/preparePlaceHumanHandSurface";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { SIDES as HUMAN_HAND_SIDES } from "../reference-frames/SIDES";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import { keyHumanLimbPoint } from "./keyHumanLimbPoint";
import { CONTACT_TURNS } from "./prepare-human-reach-meet/CONTACT_TURNS";
import type { IMeetKey } from "./prepare-human-reach-meet/IMeetKey";
import type { IMeetPose } from "./prepare-human-reach-meet/IMeetPose";
import { leftRegion } from "./prepare-human-reach-meet/leftRegion";
import { meetRotation } from "./prepare-human-reach-meet/meetRotation";
import { meetSurface } from "./prepare-human-reach-meet/meetSurface";
import { prepareFitHumanLimbKey } from "./prepareFitHumanLimbKey";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { radiansHumanCurve } from "./radiansHumanCurve";
import { createHumanMotionAbort, isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import type { FittedHumanLimbKey } from "./prepare-fit-human-limb-key/FittedHumanLimbKey";

/**
 * Place the contact surfaces on one frame and prepare two keyed reaches.
 *
 * The palm attitude and flat shape follow `everyday/internal/gestureStrokeUpright.ts`.
 * The hand-local offsets follow `gestureHands.ts` and `handGoals.ts`. The clasp
 * uses the palm-on-dorsum convention from `prepareHumanFrame.ts`.
 */
export function prepareHumanReachMeet<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IMeet<Instant>,
  maximum: number,
  margin: IAutoMovieMotionHumanDefault.IUse,
): IAutoMovieMotionHumanPreparedPart {
  const { body, subject } = context;
  const { phases, times, contact } = props;
  const ready: number = phases.time(times.contact);
  const release: number =
    times.release === undefined ? phases.end : phases.time(times.release);
  if (times.release !== undefined && release <= ready)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "times",
      value: { contact: ready, release },
      reason: "the hands must meet before they part",
      fix: "give a release instant after contact",
    });
  for (const side of HUMAN_HAND_SIDES) {
    const held: string | undefined = context.entry.holds[side];
    if (held !== undefined)
      throw createHumanMotionAbort({
        kind: "affordance",
        axis: "contact",
        value: held,
        reason: `${subject}'s ${side} hand holds ${held}`,
        fix: "free both hands before bringing them together",
      });
  }
  const retract: boolean = release < phases.end;
  const trackEnd: number = retract ? phases.end : Infinity;
  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    [
      "head",
      "leftUpperArm",
      "rightUpperArm",
      "leftLowerArm",
      "rightLowerArm",
      "leftHand",
      "rightHand",
    ],
  );
  const weights: AutoMovieEngineMotionKeyCurve.IKey[] = [
    ...(ready === 0 ? [] : [{ type: "stop" as const, time: 0, value: 0 }]),
    { type: "stop", time: ready, value: 1 },
    ...(release === ready
      ? []
      : [{ type: "stop" as const, time: release, value: 1 }]),
    ...(retract
      ? [{ type: "stop" as const, time: phases.end, value: 0 }]
      : []),
  ];
  const weight: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: weights,
  });
  const poses: Map<IAutoMovieMotionHumanPosture, IMeetPose> = new Map();
  const keys: readonly IMeetKey[] = weights.map(({ time, value }): IMeetKey => {
    const posture: IAutoMovieMotionHumanPosture = beneath(time);
    let base: IMeetPose | undefined = poses.get(posture);
    if (base === undefined) {
      const pose: IAutoMoviePose = assemble(posture).pose;
      base = { posture, pose, bones: readBones(pose) };
      poses.set(posture, base);
    }
    return { ...base, time, resting: value === 0 };
  });
  const arrival: IMeetKey = keys[ready === 0 ? 0 : 1]!;
  const site: IAutoMovieRigidTransform = prepareHumanFrame(context, props.site)(
    () => arrival.posture,
  ).at(ready);
  const touch: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "contact.touch" });
  const shape: IAutoMovieMotionHumanHand.Shape =
    contact === "fingertips" ? "point" : "flat";
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  for (const side of HUMAN_HAND_SIDES) {
    const fingers: ReturnType<typeof HumanHandShape> = HumanHandShape(
      side,
      shape,
    );
    tracks.push(prepareArm(side, fingers));
    for (const [bone, angles] of Object.entries(fingers))
      tracks.push({
        ...prepareHumanJointTrack({
          start: 0,
          end: trackEnd,
          bone: bone as AutoMovieHumanoidBone,
          blend: "replace",
          angles: [
            {
              type: "stop",
              time: ready,
              value: { x: angles![0], y: angles![1], z: angles![2] },
            },
          ],
        }),
        weight,
      });
  }

  return prepareHumanPart({
    tracks,
    events: [
      { name: "contact", time: ready },
      ...(times.release === undefined
        ? []
        : [{ name: "release", time: release }]),
    ],
    contacts: [
      {
        part: "rightHand",
        kind: "bear",
        load: 0,
        start: ready / phases.end,
        end: release / phases.end,
        region: contact === "fingertips" ? "indexTipRight" : "palmRight",
        support: {
          kind: "person",
          type: "region",
          subject,
          region: leftRegion(contact),
        },
      },
    ],
    defaults: [touch.use, margin],
  });

  function prepareArm(
    side: AutoMovieHumanSide,
    fingers: ReturnType<typeof HumanHandShape>,
  ): IAutoMovieMotionHumanPreparedLimb {
    const limb: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
    const handSlot: number = AutoMovieEngineBoneIndex[`${side}Hand`];
    const elbowSlot: number = AutoMovieEngineBoneIndex[`${side}LowerArm`];
    const shoulderSlot: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
    const surface: IAutoMovieMotionHumanHand.Surface = meetSurface(
      contact,
      side,
    );
    const local: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
      body,
      side,
      surface,
      shape,
    )();
    const place: ReturnType<typeof preparePlaceHumanHandSurface> =
      preparePlaceHumanHandSurface(local.point);
    const readPoint: ReturnType<typeof humanHandPreparePoint> =
      humanHandPreparePoint(body, side, surface, shape);
    const material: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      humanHandFrameBones(body, side, surface),
    );
    const preferred: IAutoMovieQuaternion = meetRotation(
      contact,
      side,
      site.rotation,
    );
    // Roll around the contact normal to keep opposing palms or a palm and
    // dorsum facing each other. At the fingertips, keep the palms down and
    // vary the index approach within their plane.
    const roll: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(
        contact === "fingertips" ? { x: 0, y: -1, z: 0 } : local.normal,
      );
    const fit: ReturnType<typeof prepareFitHumanLimbKey> = prepareFitHumanLimbKey(
      {
        body,
        limb,
        command: "AutoMovieMotionHumanReach.meet",
        ...(context.work === undefined ? {} : { work: context.work }),
      },
      [{}],
    );
    type FittedKey = FittedHumanLimbKey;
    const settled: Map<IAutoMoviePose, FittedKey> = new Map();
    let refusal: HumanMotionAbort | undefined;
    for (const turn of CONTACT_TURNS) {
      const wrist: IAutoMovieMotionHumanHand.IWrist = place(
        site.position,
        turn === 0
          ? preferred
          : AutoMovieEngineQuaternion.multiply(preferred, roll(turn)),
      );
      try {
        const stops: readonly IHumanLimbKey[] = keys.map(
          (key: IMeetKey): IHumanLimbKey => stop(key, wrist),
        );
        const meeting: Map<IAutoMoviePose, FittedKey> = new Map();
        const seeds: readonly FittedKey[] = stops.map(
          (key: IHumanLimbKey, index: number): FittedKey => {
            const cache: Map<IAutoMoviePose, FittedKey> =
              keys[index]!.resting ? settled : meeting;
            let seed: FittedKey | undefined = cache.get(key.pose);
            if (seed === undefined) {
              seed = requireHumanValidation(fit(key, index));
              cache.set(key.pose, seed);
            }
            return seed;
          },
        );
        const arm: IAutoMovieMotionHumanPreparedLimb = {
          type: "limb",
          limb,
          start: 0,
          end: trackEnd,
          position: prepareHumanCurve({
            type: "vector",
            keys: stops.map(keyHumanLimbPoint),
          }),
          rotation: prepareHumanCurve({
            type: "rotation",
            keys: stops.map(({ time, goal }) => ({
              type: "stop",
              time,
              value: goal.rotation,
            })),
          }),
          swivel: angle((seed: FittedKey): number => seed.swivel, true),
          twist: angle((seed: FittedKey): number => seed.twist ?? 0, false),
        };
        function angle(
          value: (seed: FittedKey) => number,
          wrap: boolean,
        ): IAutoMovieMotionHumanPreparedCurve {
          return radiansHumanCurve(
            prepareHumanCurve({
              type: "scalar",
              angle: wrap,
              keys: stops.map(({ time }, i) => ({
                type: "stop",
                time,
                value: value(seeds[i]!),
              })),
            }),
          );
        }
        const lay: ReturnType<typeof prepareLayPreparedLimb> =
          prepareLayPreparedLimb(body, arm);
        for (const { time, resting, posture } of keys) {
          if (resting) continue;
          const laid: IAutoMovieMotionHumanPosture = lay(time, [], posture);
          const shown: IAutoMoviePose = assemble({
            ...laid,
            joints: { ...laid.joints, ...fingers },
          }).pose;
          const gap: number = AutoMovieEngineVector3.distance(
            readPoint(material(shown)),
            site.position,
          );
          // Give each hand half the budget so their mutual gap also stays
          // within the contact bound.
          if (gap > touch.value / 2)
            throw createHumanMotionAbort({
              kind: "reach",
              axis: "site",
              value: gap,
              feasible: { kind: "range", minimum: 0, maximum: touch.value / 2, unit: "m" },
              reason: `the displayed surface misses the shared contact at ${time} s`,
              fix: "move or turn the site to where both hands can meet it",
            });
        }
        return arm;
      } catch (error: unknown) {
        if (!(isHumanMotionAbort(error)) || error.kind !== "reach")
          throw error;
        refusal ??= error;
      }
    }
    throw createHumanMotionAbort({
      kind: "reach",
      axis: "site",
      value: refusal!.value,
      feasible: refusal!.feasible,
      reason: `${subject}'s ${side} arm cannot meet the site: ${refusal!.reason}`,
      fix: "move or turn the site to where both hands can reach it",
    });

    function stop(key: IMeetKey, wrist: IAutoMovieMotionHumanHand.IWrist): IHumanLimbKey {
      const { pose, time, bones } = key;
      const elbow: IAutoMovieVector3 = bones[elbowSlot]!.worldPosition;
      if (key.resting) {
        const hand: IAutoMovieResolvedBone = bones[handSlot]!;
        return {
          type: "stop",
          time,
          pose,
          goal: {
            point: hand.worldPosition,
            rotation: hand.worldRotation,
            bend: elbow,
          },
        };
      }
      const shoulder: IAutoMovieVector3 = bones[shoulderSlot]!.worldPosition;
      const distance: number = AutoMovieEngineVector3.distance(
        shoulder,
        wrist.point,
      );
      if (distance > maximum)
        throw createHumanMotionAbort({
          kind: "reach",
          axis: "site",
          value: distance,
          feasible: { kind: "range", minimum: null, maximum, unit: "m" },
          reason: `${subject}'s ${side} wrist exceeds its reach margin at ${time} s`,
          fix: "bring the site nearer the chest",
        });
      const pole: IAutoMovieVector3 | null = AutoMovieEngineHingedArmSwivel.natural(
        shoulder,
        wrist.point,
        bones[AutoMovieEngineBoneIndex.head]!.worldPosition,
      );
      return {
        type: "stop",
        time,
        pose,
        goal: {
          ...wrist,
          bend: pole === null
            ? elbow
            : AutoMovieEngineVector3.add(shoulder, pole),
          reach: "exact",
        },
      };
    }
  }
}
