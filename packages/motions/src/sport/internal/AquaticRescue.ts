import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkRegion } from "../../internal/trunk-pose/prepareHumanTrunkRegion";
import { trajectoryArmGoal } from "../../internal/arm-placement/trajectoryArmGoal";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import {
  prepareHumanHandAlignment,
} from "../../internal/hand-kinematics/prepareHumanHandAlignment";
import { prepareHumanShapeBlend } from "../../internal/pose-shape-blend/prepareHumanShapeBlend";
import { AquaticPosture } from "./AquaticPosture";
import { AquaticRescueBounds } from "./AquaticRescueBounds";

/*
 * A water rescue as the American Red Cross Lifeguarding manual describes it:
 * the rescuer swims to the victim, takes a cross-chest hold from behind and
 * tows alongside with a scissor kick to a named edge. The victim reclines
 * around the chest held by the rescuer and keeps the mouth clear of the
 * water. The victim's sternum follows the path from the hold toward the edge.
 * The rescuer's palm follows that displayed surface through the turn and tow.
 */
export namespace AquaticRescue {
  /*
   * The rescuer: approach, hold and tow.
   */
  export function rescuer(
    context: AquaticPosture.Context,
    water: number,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, entry, params, offset: start } = context;
    const victim: IAutoMovieMotionHumanPerformerReader = partnerOf(context);
    const from: IAutoMovieVector3 = victim.root(start).position;
    const tow: ITow = plan(from, edgeOf(context));
    const along: ReturnType<typeof prepareAlong> = prepareAlong(tow);
    const keyed: ReturnType<typeof AquaticPosture.prepareKey> =
      AquaticPosture.prepareKey(entry.posture);
    const away: IAutoMovieVector3 = AutoMovieEngineVector3.cross(tow.toward, {
      x: 0,
      y: 1,
      z: 0,
    });
    const beside: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      away,
      body.measure.hipHalfWidth +
        body.measure.thighRadius +
        victim.body.measure.hipHalfWidth +
        victim.body.measure.thighRadius,
    );
    const behind: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(
        from,
        AutoMovieEngineVector3.scale(tow.toward, AquaticRescueBounds.BEHIND),
      ),
      beside,
    );
    // The crawl stops `STANDOFF` short of the hold, clear of the victim's
    // flailing body, and the rescuer glides in onto its side as it takes
    // the hold.
    const gap: number = Math.hypot(
      behind.x - entry.posture.root.x,
      behind.z - entry.posture.root.z,
    );
    const standoff: IAutoMovieVector3 =
      gap > AquaticRescueBounds.STANDOFF
        ? AutoMovieEngineVector3.add(behind, {
            x:
              ((entry.posture.root.x - behind.x) / gap) *
              AquaticRescueBounds.STANDOFF,
            y: 0,
            z:
              ((entry.posture.root.z - behind.z) / gap) *
              AquaticRescueBounds.STANDOFF,
          })
        : behind;
    const approach: number = Math.max(0, gap - AquaticRescueBounds.STANDOFF);
    const limit: number = params.duration ?? Infinity;
    if (approach / AquaticRescueBounds.SWIM > limit)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "partner",
        value: params.partner ?? null,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: AquaticRescueBounds.SWIM * limit,
          unit: "m",
        },
        reason: `the victim is ${approach.toFixed(2)} m away, beyond the ${(AquaticRescueBounds.SWIM * limit).toFixed(2)} m a rescuer swims in ${limit} s`,
        fix: "start the rescuer nearer, or allow more time before submersion",
      });
    const arrive: number = approach / AquaticRescueBounds.SWIM;
    const hold: number = arrive + AquaticRescueBounds.GRIP;
    const end: number = hold + tow.end;
    const exercise = prepareExerciseKeyFrom(body);
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    // The approach is a front crawl: the arms recover over the water in turn.
    // The crawl's strokes shorten over the last `NEAR` seconds of the
    // approach, so the arms do not reach into the victim the rescuer comes
    // up behind.
    function swimAt(t: number): IAutoMovieMotionHumanPosture {
      const near: number = Math.max(
        0,
        Math.min(1, (arrive - t) / AquaticRescueBounds.NEAR),
      );
      const stroke: number =
        near * Math.sin((2 * Math.PI * t) / AquaticRescueBounds.STROKE);
      return keyed(
        exercise(
          { pitch: 80, neck: -20 },
          { hip: 5, knee: 10, elbow: 20 },
          arm(95 + 50 * stroke),
          arm(95 - 50 * stroke),
        ),
      );
    }
    // The recovering arm swings wide of the head and the pulling arm wide of
    // the chest. Past 90 degrees of flexion this joint order turns abduction
    // medial (`AquaticPolo`'s blocking arm), so a fixed spread carried both
    // pulling hands together under the chest at mid-stroke, where the thumbs
    // crossed, and the recovering arm toward the head. The spread is scaled by
    // the flexion's cosine: outward on both sides of 90 degrees, and none at
    // 90, where abduction turns the arm about itself.
    function arm(shoulder: number): IAutoMovieMotionHumanExerciseKey.ILimb {
      return {
        shoulder,
        raise: 40 * Math.cos((shoulder * Math.PI) / 180),
      };
    }
    const swim: IAutoMovieMotionHumanPosture = swimAt(arrive);
    const side: IAutoMovieMotionHumanPosture = keyed(
      exercise(
        { pitch: 70, roll: 35, neck: -10 },
        { hip: 30, knee: 40, shoulder: 60, raise: 30, elbow: 70 },
      ),
    );
    const turn: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      swim,
      side,
    );
    const hipsAt: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(body, ["hips"]);
    function hipsOf(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
      return hipsAt(posture)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    }
    // Both kicks change only descendants of the hips. The transition is
    // the only interval where the hips follow a varying trunk attitude.
    const crawlHips: IAutoMovieVector3 = hipsOf(swim);
    const relaxed = HumanHandShape("left", "relaxed");
    const fingers = prepareHumanShapeBlend(relaxed, {
      ...relaxed,
      ...Object.fromEntries(
        Object.entries(HumanHandShape("left", "flat")).filter(
          ([bone]) => !bone.startsWith("leftThumb"),
        ),
      ),
    });

    const behindFlat: IAutoMovieVector3 = { ...behind, y: 0 };
    const approachAt = AutoMovieEngineVector3.prepareLerp(
      { ...entry.posture.root, y: 0 },
      { ...standoff, y: 0 },
    );
    const alongsideAt = AutoMovieEngineVector3.prepareLerp(
      { ...standoff, y: 0 },
      behindFlat,
    );
    const kickClearance: number =
      body.measure.thigh * Math.sin((25 * Math.PI) / 180);
    // The body without the holding arm's goal.
    function bodyAt(t: number): IAutoMovieMotionHumanPosture {
      t = Math.max(0, Math.min(end, t));
      const shaped: IAutoMovieMotionHumanPosture =
        t < arrive ? swimAt(t) : turn((t - arrive) / AquaticRescueBounds.GRIP);
      const where: IAutoMovieVector3 =
        t < arrive
          ? approachAt(t / arrive)
          : t < hold
            ? alongsideAt(share((t - arrive) / AquaticRescueBounds.GRIP))
            : AutoMovieEngineVector3.add(
                behindFlat,
                AutoMovieEngineVector3.add(
                  AutoMovieEngineVector3.scale(tow.toward, along(t - hold)),
                  AutoMovieEngineVector3.scale(
                    away,
                    kickClearance *
                      share(Math.min(1, (t - hold) / AquaticRescueBounds.GRIP)),
                  ),
                ),
              );
      const hips: IAutoMovieVector3 = t < arrive ? crawlHips : hipsOf(shaped);
      const placed: IAutoMovieMotionHumanPosture = AquaticPosture.translate(
        shaped,
        AutoMovieEngineVector3.add(shaped.root, {
          x: where.x - hips.x,
          y: water - 0.15 - hips.y,
          z: where.z - hips.z,
        }),
      );
      if (t < arrive) return placed;
      // The legs scissor under the side-lying rescuer, the kick growing in
      // as the turn onto the side is taken, so the legs move on from the
      // crawl's without a jump.
      const k: number = share(
        Math.min(1, (t - arrive) / AquaticRescueBounds.GRIP),
      );
      const swing: number =
        k * Math.sin((2 * Math.PI * (t - arrive)) / AquaticRescueBounds.KICK);
      // Turn both kick planes away together to clear the victim's feet and
      // retain the space between the rescuer's left and right shank.
      const separation: number = share(
        Math.min(1, Math.max(0, (t - hold) / AquaticRescueBounds.GRIP)),
      );
      function kicked(
        bone: AutoMovieHumanoidBone,
        degrees: number,
      ): readonly [number, number, number] {
        const [x, y, z]: readonly [number, number, number] = placed.joints[
          bone
        ] ?? [0, 0, 0];
        const spread =
          bone === "leftUpperLeg"
            ? -30 * separation
            : bone === "rightUpperLeg"
              ? 30 * separation
              : 0;
        return [x + degrees, y + spread, z];
      }
      return {
        ...placed,
        joints: {
          ...placed.joints,
          leftUpperLeg: kicked("leftUpperLeg", 25 * swing),
          rightUpperLeg: kicked("rightUpperLeg", -25 * swing),
          leftLowerLeg: kicked("leftLowerLeg", 20 * swing),
          rightLowerLeg: kicked("rightLowerLeg", -20 * swing),
        },
      };
    }
    function prepareSwimming(
      plannedGrip?: (t: number, clearance: boolean) => IHoldWorld,
      reachAtHold?: number,
    ): IAutoMovieMotionHumanActionPlan {
      function preparePosture(
        channels?: readonly AutoMovieMotionHumanChannel[],
      ): IAutoMovieMotionHumanActionPlan.Read {
        const readArm: boolean =
          channels === undefined || channels.includes("leftArm");
        return (t: number): IAutoMovieMotionHumanPosture => {
          const shaped: IAutoMovieMotionHumanPosture = bodyAt(t);
          if (t < arrive) return shaped;
          if (!readArm && t < hold) return shaped;
          const target: IHoldWorld = plannedGrip?.(t, readArm) ?? firstGrip;
          const placed: IAutoMovieMotionHumanPosture =
            t < hold || reachAtHold === undefined
              ? shaped
              : drawAlongside(shaped, target.wrist, reachAtHold);
          return !readArm
            ? placed
            : {
                ...placed,
                limbs: {
                  ...placed.limbs,
                  leftArm:
                    t >= hold && plannedGrip === undefined
                      ? firstLocal
                      : inFrame(
                          chestAt(placed)[AutoMovieEngineBoneIndex.chest]!,
                          target,
                        ),
                },
              };
        };
      }
      return {
        end,
        contacts: [],
        events: [
          { name: "approach", time: 0 },
          { name: "alongside", time: arrive },
          { name: "hold", time: hold },
          { name: "tow", time: hold },
          { name: "relax", time: end },
        ],
        posture: preparePosture(),
        preparePosture,
      };
    }

    // The victim stays at the hold position during the reach. During the tow
    // its displayed sternum and skin set the hand's position and attitude
    // as the victim reclines. The near elbow bends back toward the rescuer.
    const sternum: IAutoMovieHumanoidSurfaces.IFrame =
      victim.body.surfaces.regions.sternum;
    const colliders: readonly AutoMovieHumanoidBone[] =
      victim.body.colliders.bones;
    const requested: readonly AutoMovieHumanoidBone[] = colliders.includes(
      sternum.bone,
    )
      ? colliders
      : [...colliders, sternum.bone];
    const sternumOnly: readonly AutoMovieHumanoidBone[] = [sternum.bone];
    const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
      body,
      "left",
      "palm",
    )();
    const align: ReturnType<typeof prepareHumanHandAlignment> =
      prepareHumanHandAlignment(palm);
    const surface =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        sternum,
      );
    const colliderPlacement = prepareHumanColliderPlacement(victim.body);
    const sternumIndex: number = AutoMovieEngineBoneIndex[sternum.bone];
    const readClearance = victim.prepareBones(requested);
    const readSternum = victim.prepareBones(sternumOnly);
    function holdWorld(t: number, clearance: boolean): IHoldWorld {
      const bones: IAutoMovieResolvedBones = (clearance ? readClearance : readSternum)(
        start + Math.max(hold, t),
      );
      const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = surface(
        bones[sternumIndex]!,
      );
      const chest: IAutoMovieVector3 = placed.point;
      // The palm lies on the sternum, facing into it, the fingers across
      // the victim's chest: the hand rests on the skin, not in it.
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(placed.normal, tow.toward),
      );
      const rotation: IAutoMovieQuaternion = align({
        normal: AutoMovieEngineVector3.scale(placed.normal, -1),
        forward: across,
      });
      return {
        wrist: AutoMovieEngineVector3.subtract(
          chest,
          AutoMovieEngineQuaternion.rotateVector(rotation, palm.point),
        ),
        rotation,
        contact: palm.point,
        rests: clearance ? colliderPlacement(bones) : [],
        bend: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(
            chest,
            AutoMovieEngineVector3.scale(tow.toward, 0.25),
          ),
          {
            x: 0,
            y: 0.1,
            z: 0,
          },
        ),
      };
    }
    const firstGrip: IHoldWorld = holdWorld(hold, true);
    // The hold in the rescuer's chest frame `own`.
    function inFrame(
      own: IAutoMovieResolvedBone,
      w: IHoldWorld,
    ): IAutoMovieHumanLimbGoal {
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        own.worldRotation,
      );
      function local(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, own.worldPosition),
        );
      }
      return {
        on: "chest",
        point: local(w.wrist),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, w.rotation),
        contact: w.contact,
        // Express the observed victim colliders in the same frame as the
        // wrist so the arm fit can keep clear of the body around the hold.
        clearanceOn: {
          clear: [],
          rests: w.rests.map(
            (
              segment: IAutoMovieMotionHumanColliders.IPlaced,
            ): IAutoMovieMotionHumanColliders.IPlaced => ({
              ...segment,
              pose: {
                position: local(segment.pose.position),
                rotation: AutoMovieEngineQuaternion.multiply(
                  inverse,
                  segment.pose.rotation,
                ),
              },
            }),
          ),
        },
        bend: local(w.bend),
      };
    }
    const chestAt: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(body, ["chest"]);
    const firstLocal: IAutoMovieHumanLimbGoal = inFrame(
      chestAt(bodyAt(hold))[AutoMovieEngineBoneIndex.chest]!,
      firstGrip,
    );
    const shoulderAt: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(body, ["leftUpperArm"]);
    // Keep the elbow's reach reserve at the hold. The victim's turn changes
    // both the wrist attitude and its offset from the retained skin point.
    // Move alongside on the water plane when that change draws the held
    // wrist outside the current shoulder's reach.
    function drawAlongside(
      posture: IAutoMovieMotionHumanPosture,
      wrist: IAutoMovieVector3,
      reach: number,
    ): IAutoMovieMotionHumanPosture {
      const shoulder: IAutoMovieVector3 =
        shoulderAt(posture)[AutoMovieEngineBoneIndex.leftUpperArm]!
          .worldPosition;
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        wrist,
        shoulder,
      );
      const flat: number = Math.hypot(delta.x, delta.z);
      const limit: number = Math.sqrt(Math.max(0, reach ** 2 - delta.y ** 2));
      if (flat <= limit) return posture;
      const share: number = 1 - limit / flat;
      return AquaticPosture.translate(posture, {
        x: posture.root.x + delta.x * share,
        y: posture.root.y,
        z: posture.root.z + delta.z * share,
      });
    }
    // The near arm reaches from its last crawl stroke to the victim's
    // sternum as one admitted trajectory and holds it through the tow
    // (`trajectoryArmGoal`); the victim never reads the rescuer.
    const swimming: IAutoMovieMotionHumanActionPlan = prepareSwimming();
    const opening: IAutoMovieMotionHumanPosture = swimming.posture(arrive);
    const rest = AquaticPosture.prepareRest(body, opening)("left");
    function trajectory(
      plan: IAutoMovieMotionHumanActionPlan,
    ): IAutoMovieMotionHumanActionPlan {
      return trajectoryArmGoal({
        context,
        plan,
        side: "left",
        rest,
        span: { start: arrive, ready: hold, relax: end, end },
      });
    }
    // Resolve the cue on a provisional trajectory so the victim can align its
    // takeover to it. Rebuild the arm trajectory after both actions have
    // been placed, when the victim's moving sternum can be read.
    const preliminary: IAutoMovieMotionHumanActionPlan = trajectory(swimming);
    function prepareFingers(
      plan: IAutoMovieMotionHumanActionPlan,
    ): IAutoMovieMotionHumanActionPlan {
      function preparePosture(
        channels?: readonly AutoMovieMotionHumanChannel[],
      ): IAutoMovieMotionHumanActionPlan.Read {
        const read: IAutoMovieMotionHumanActionPlan.Read =
          channels === undefined
            ? plan.posture
            : (plan.preparePosture?.(channels) ?? plan.posture);
        if (channels !== undefined && !channels.includes("leftHand"))
          return read;
        return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
          const posture = read(t, projection, evaluation);
          if (t < arrive) return posture;
          // Form the fingers in their own channel. The long fingers extend over
          // the victim's curved chest while the thumb and solved wrist hold
          // their trajectory.
          const extension: number = share(
            Math.min(1, (t - arrive) / (hold - arrive)),
          );
          return {
            ...posture,
            joints: { ...posture.joints, ...fingers(extension) },
          };
        };
      }
      return { ...plan, posture: preparePosture(), preparePosture };
    }
    return {
      ...prepareFingers(preliminary),
      prepare: (): IAutoMovieMotionHumanActionPlan => {
        // Every sample before the hold refers to this same victim pose.
        // The torso continues to read the sternum as the victim turns.
        const held: IHoldWorld = holdWorld(hold, true);
        const plannedGrip = (t: number, clearance: boolean): IHoldWorld =>
          t <= hold ? held : holdWorld(t, clearance);
        const reachAtHold: number = Math.max(
          AutoMovieEngineVector3.distance(
            shoulderAt(bodyAt(hold))[AutoMovieEngineBoneIndex.leftUpperArm]!
              .worldPosition,
            held.wrist,
          ),
          body.measure.upperArm +
            body.measure.forearm -
            body.measure.forearmRadius,
        );
        const coupled: IAutoMovieMotionHumanActionPlan = trajectory(
          prepareSwimming(plannedGrip, reachAtHold),
        );
        const selected: IAutoMovieMotionHumanActionPlan =
          coupled.prepare?.() ?? coupled;
        return prepareFingers(selected);
      },
    };
  }

  /*
   * The victim: face up, carried along the tow from the rescuer's hold.
   */
  export function towed(
    context: AquaticPosture.Context,
    water: number,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, entry } = context;
    partnerOf(context);
    const tow: ITow = plan(entry.posture.root, edgeOf(context));
    const along: ReturnType<typeof prepareAlong> = prepareAlong(tow);
    const back: IAutoMovieMotionHumanPosture = AquaticPosture.prepareKey(
      entry.posture,
    )(
      prepareExerciseKeyFrom(body)(
        { pitch: -60, neck: 10 },
        { hip: 20, knee: 20, shoulder: 14, raise: 8, elbow: 70 },
      ),
    );
    const lie: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      entry.posture,
      back,
    );
    const sternumAt = prepareHumanTrunkRegion({ body, region: "sternum" });
    const mouthAt = prepareHumanTrunkRegion({ body, region: "mouth" });
    const first = sternumAt(lie(0)).point;
    const settled = lie(1);
    const settledMouth: number = mouthAt(settled).point.y;
    const settledSternum: IAutoMovieVector3 = sternumAt(settled).point;
    const end: number = tow.end;
    return {
      end,
      contacts: [],
      events: [
        { name: "held", time: 0 },
        { name: "arrive", time: end },
      ],
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        t = Math.max(0, Math.min(end, t));
        const settling: boolean = t < AquaticRescueBounds.GRIP;
        const ratio: number = t / AquaticRescueBounds.GRIP;
        const shape = lie(ratio);
        // Leave the distress arm press as the hold closes. The wrists drop
        // before the trunk rolls, then travel with its chest as it reclines.
        const arms = settling ? lie(3 * ratio).joints : shape.joints;
        const shaped: IAutoMovieMotionHumanPosture = {
          ...shape,
          joints: {
            ...shape.joints,
            leftUpperArm: arms.leftUpperArm,
            rightUpperArm: arms.rightUpperArm,
            leftLowerArm: arms.leftLowerArm,
            rightLowerArm: arms.rightLowerArm,
            leftHand: arms.leftHand,
            rightHand: arms.rightHand,
          },
        };
        const where: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          { ...tow.from, y: 0 },
          AutoMovieEngineVector3.scale(tow.toward, along(t)),
        );
        const lift: number =
          water +
          AquaticRescueBounds.CLEAR -
          (settling ? mouthAt(shaped).point.y : settledMouth);
        // The torso tilts about the hold instead of taking the sternum off
        // the planned horizontal tow path. The mouth still sets the height.
        const sternum: IAutoMovieVector3 = settling
          ? sternumAt(shaped).point
          : settledSternum;
        return AquaticPosture.translate(shaped, {
          x: where.x + first.x - sternum.x,
          y: shaped.root.y + lift,
          z: where.z + first.z - sternum.z,
        });
      },
    };
  }

  /*
   * The tow from the victim's position to `SHORT` before the edge.
   */
  function plan(from: IAutoMovieVector3, edge: IAutoMovieVector3): ITow {
    const flat: IAutoMovieVector3 = {
      x: edge.x - from.x,
      y: 0,
      z: edge.z - from.z,
    };
    const distance: number = AutoMovieEngineVector3.length(flat);
    const length: number = Math.max(0, distance - AquaticRescueBounds.SHORT);
    return {
      from,
      toward:
        distance > 0
          ? AutoMovieEngineVector3.scale(flat, 1 / distance)
          : { x: 0, y: 0, z: 1 },
      length,
      end: Math.max(AquaticRescueBounds.GRIP, length / AquaticRescueBounds.TOW),
    };
  }

  /*
   * Metres along the tow at a second of it, at the tow speed with a
   * minimum-jerk start and stop.
   */
  function prepareAlong(tow: ITow): (t: number) => number {
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number =>
      tow.length * share(Math.min(1, Math.max(0, t / tow.end)));
  }

  /*
   * The named partner, or a refusal.
   */
  function partnerOf(
    context: AquaticPosture.Context,
  ): IAutoMovieMotionHumanPerformerReader {
    const partner: string | undefined = context.params.partner;
    if (partner === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: null,
        reason: "a rescue joins a rescuer and a victim",
        fix: "name the other performer in partner",
      });
    return context.performer(partner);
  }

  /*
   * The edge the tow heads for, or a refusal.
   */
  function edgeOf(context: AquaticPosture.Context): IAutoMovieVector3 {
    const at: IAutoMovieVector3 | undefined = context.params.at;
    if (at === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: null,
        reason: "a tow heads for a named edge or shore",
        fix: "give the edge point in at",
      });
    return at;
  }
}

/*
 * The rescue's shared geometry, read the same way by the rescuer and the
 * victim.
 */
interface ITow {
  /*
   * The victim's root at the hold, world metres.
   */
  from: IAutoMovieVector3;

  /*
   * Unit horizontal direction toward the edge.
   */
  toward: IAutoMovieVector3;

  /*
   * Metres the victim travels.
   */
  length: number;

  /*
   * Seconds the tow takes.
   */
  end: number;
}

/*
 * The rescuer's hold and the victim's colliders in world coordinates.
 */
interface IHoldWorld {
  /*
   * The wrist on the victim's sternum, world metres.
   */
  wrist: IAutoMovieVector3;

  /*
   * The hand's world rotation, its palm into the sternum.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * The palm's point in the hand's frame, the contact the goal lays.
   */
  contact: IAutoMovieVector3;

  /*
   * The victim's colliders where the hold is taken, placed in the world.
   */
  rests: readonly IAutoMovieMotionHumanColliders.IPlaced[];

  /*
   * The world point the elbow bends toward.
   */
  bend: IAutoMovieVector3;
}
