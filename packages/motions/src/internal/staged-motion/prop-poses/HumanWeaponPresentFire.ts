import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanWeaponHeld,
  IAutoMovieMotionHumanWeaponPresent,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanArmPlannedTogether } from "../../arm-pose-planning/humanArmPlannedTogether";
import { motionClockPhrase } from "../partner-sequences/motionClockPhrase";
import { motionManner } from "../../phase-clock/motionManner";
import { motionMannerTime } from "../../phase-clock/motionMannerTime";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { planStrikingBlade } from "../../striking-blade/planStrikingBlade";
import { readStrikingHeldInterrupts } from "../../striking-held/readStrikingHeldInterrupts";
import {
  humanWeaponHeldSetup,
  humanWeaponHeldHeld,
  humanWeaponHeldCarried,
} from "./HumanWeaponHeld";
import {
  HUMAN_WEAPON_PRESENT_RISE,
  HUMAN_WEAPON_PRESENT_SHOT,
  HUMAN_WEAPON_PRESENT_DISPERSION,
} from "./HumanWeaponPresent";
import { HumanWeaponPresentOnChest } from "./HumanWeaponPresentOnChest";
import { type IHumanWeaponFireRecoilRecoil } from "./humanWeaponFireRecoil";
import { prepareHumanWeaponFireRecoil } from "./prepareHumanWeaponFireRecoil";
import { prepareHumanWeaponPresentPlacedElbows } from "./prepareHumanWeaponPresentPlacedElbows";
import { prepareFrame as humanHandPrepareFrame } from "../../hand-placement/human-hand/prepareFrame";
import { quantity as humanSkillQuantity } from "../../striking-timing/human-skill/quantity";
import { prepareAt as humanSupportFramePrepareAt } from "../../carrier-support/human-support-frame/prepareAt";

/**
 * Fire one shot from where the weapon is held: the trigger breaks at
 * `strokeStart` (the decisive instant), the recoil peaks at `stroke`, and the
 * weapon is back where it was held at the end.
 */
export const HumanWeaponPresentFire: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWeaponPresent.IWield> =
  {
    name: "fireWeapon",
    interrupts: readStrikingHeldInterrupts("relax"),
    overlay: true,
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWeaponPresent.IWield>,
    ): IAutoMovieMotionHumanActionPlan => {
      const s: IAutoMovieMotionHumanWeaponHeld.ISetup = humanWeaponHeldSetup(
        context,
        humanWeaponHeldHeld(context),
      );
      const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
        context.body,
      );
      const bones: IAutoMovieResolvedBones = readBones(context.entry.pose);
      const entered: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
        point: humanHandPrepareFrame(context.body, s.tool.side, "grip")(bones)
          .point,
        rotation:
          bones[
            s.tool.side === "left"
              ? AutoMovieEngineBoneIndex.leftHand
              : AutoMovieEngineBoneIndex.rightHand
          ]!.worldRotation,
      };
      // Over a carrier the hand is laid on the chest the carrier holds at
      // the shot's own start, kept where the entry put it on the chest, so
      // a moving support never leaves the shot's hand behind; on foot it is
      // the entry's own.
      const held: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        context.carrier === undefined
          ? entered
          : HumanWeaponPresentOnChest(
              entered,
              bones[AutoMovieEngineBoneIndex.chest]!,
              readBones(
                prepareResolveHumanPosture(context.body)(
                  context.carrier.posture(0),
                ).pose,
              )[AutoMovieEngineBoneIndex.chest]!,
            );
      const rise: number = humanSkillQuantity(
        context.skill,
        "recovery",
        HUMAN_WEAPON_PRESENT_RISE[0],
        HUMAN_WEAPON_PRESENT_RISE[1],
      );
      const recoil: IHumanWeaponFireRecoilRecoil = prepareHumanWeaponFireRecoil(
        held.rotation,
        s.tool.axis,
        s.tool.edge,
        rise,
      );
      const { bore, about } = recoil;
      const clock: IAutoMovieMotionClock = motionMannerTime(
        motionClockPhrase({
          prepare: 0,
          delay: HUMAN_WEAPON_PRESENT_SHOT.press,
          attack: HUMAN_WEAPON_PRESENT_SHOT.rise,
          retract: HUMAN_WEAPON_PRESENT_SHOT.recover,
        }),
        motionManner(context, context.params.manner),
        // The rise to the recoil's peak is the shot's impulse, which neither
        // the manner nor the performer times.
        { fixed: ["strokeStart"] },
      );
      const shot: IAutoMovieMotionHumanActionPlan = planStrikingBlade(
        context,
        {
          tool: s.tool,
          clock,
          path: (
            ratio: number,
          ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => ({
            point: held.point,
            rotation: recoil.turned(ratio),
          }),
          back: s.tool.length,
          support: s.support,
          advance: "none",
          line: { x: 0, y: 0, z: 1 },
          stay: false,
          stop: 1,
          decisive: "strokeStart",
          kept: true,
        },
      );

      // The trigger is pressed to its full travel by the break and springs
      // back by the end, on the clock's minimum-jerk envelope.
      const trigger: IAutoMovieAffordance | undefined =
        context.params.gun === undefined
          ? undefined
          : (context.prop(context.params.gun).prop.affordances ?? []).find(
              (a: IAutoMovieAffordance): boolean => a.kind === "trigger",
            );
      const full: number | undefined = trigger?.travel;
      const envelope: ((t: number) => number) | undefined =
        trigger === undefined || full === undefined
          ? undefined
          : clock.envelope(["start", "strokeStart"], ["strokeEnd", "end"]);
      const drives: IAutoMovieMotionPropDrive[] =
        trigger === undefined || full === undefined || envelope === undefined
          ? []
          : [
              {
                prop: context.params.gun!,
                articulation: trigger.id,
                start: 0,
                end: 1,
                travel: (t: number): number => full * envelope(t),
              },
            ];

      // The shot leaves the muzzle along the bore, its direction drawn
      // inside the declared dispersion's cone from the shooter's own stream
      // (uniform over the cone's disc), at the break plus the lock's time,
      // with the support's velocity added.
      const fired: IAutoMovieMotionHumanWeaponPresent.IWield["shot"] =
        context.params.shot;
      const launches: IAutoMovieMotionPropLaunch[] = [];
      if (fired !== undefined) {
        const random: ReturnType<typeof context.random> =
          context.random("dispersion");
        const off: number =
          HUMAN_WEAPON_PRESENT_DISPERSION * Math.sqrt(random.float(0));
        const around: number = 360 * random.float(1);
        const square: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.prepareAxisAngle(bore)(around),
            about,
          );
        const direction: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.prepareAxisAngle(square)(off),
            bore,
          );
        const time: number = clock.time("strokeStart") + (fired.lock ?? 0);
        launches.push({
          prop: fired.prop,
          time: time,
          point: AutoMovieEngineVector3.add(
            held.point,
            AutoMovieEngineQuaternion.rotateVector(held.rotation, s.tool.tip),
          ),
          velocity: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(direction, fired.speed),
            humanSupportFramePrepareAt(context)(context.offset + time)
              .velocity,
          ),
          attitude: { kind: "velocity" },
        });
      }
      const shooting: IAutoMovieMotionHumanActionPlan = humanWeaponHeldCarried(
        context,
        s,
        {
          ...shot,
          ...(drives.length === 0 ? {} : { drives }),
          ...(launches.length === 0 ? {} : { launches }),
        },
      );
      if (s.support === null) return shooting;
      // Two hands on one weapon ride the shot in one trajectory, the hands on
      // it excused from each other, so neither arm is refitted at each
      // instant and both stay rigid on the weapon through the recoil.
      const other: AutoMovieHumanSide =
        s.tool.side === "left" ? "right" : "left";
      return trajectoryArmGoal({
        context,
        plan: prepareHumanWeaponPresentPlacedElbows(
          context.body,
          shooting,
          s.tool.side,
        ),
        side: s.tool.side,
        grasp: ["hand"],
        span: {
          start: 0,
          ready: Math.min(clock.time("strokeStart"), shooting.end),
          relax: shooting.end,
          end: shooting.end,
        },
        // The clock is the law's own, lengthened by a slower tempo.
        together: humanArmPlannedTogether(
          context.handover,
          true,
          context.tempo,
        ),
        with: [
          {
            side: other,
            grasp: ["hand"],
          },
        ],
      });
    },
  };
