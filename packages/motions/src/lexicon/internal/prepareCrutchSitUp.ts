import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrutchSit,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { rise } from "../../everyday/internal/rise";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { crutchSitKit } from "./crutchSitKit";
import { crutchSitPath } from "./crutchSitPath";
import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";

/*
 * Rise from a chair with two crutches held in the injured side's hand, in the
 * prescribed order (Cornell Health and HealthLinkBC, Using crutches), entered
 * as the crutch sit leaves the body.
 *
 * The rise law stands the body on the sound leg while the sound hand pushes on
 * the chair until the seat is left (`seatOff`) and the injured side's hand
 * brings the crutches back upright side by side before the body by `standing`
 * (`crutchSitKit.gathered`), their tips sliding back on the floor; the injured
 * leg goes from its seated angles to `STANDING`. Then the sound hand takes its
 * crutch back from beside the other (`taken`, `crutchSitPath.grasped`), and
 * both crutches are carried to stand `TRIPOD` beside and ahead of the feet
 * (`planted`).
 * Parameter context: The crutch sit's context.
 * Parameter kit: Its shared reads.
 * Returns: The order's plan before the arms are traced.
 */
export function prepareCrutchSitUp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrutchSit>,
  kit: crutchSitKit.IKit,
): crutchSitKit.IOrder {
  const { body, entry, injured, sound, crutch, subject }: crutchSitKit.IKit =
    kit;

  // The crutches as the sit left them: tilted, their tips on the floor.
  const cA: crutchSitPath.ICrutch = crutch[injured];
  const frameA: IAutoMovieRigidTransform = kit.start(injured);
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frameA.position,
    AutoMovieEngineQuaternion.rotateVector(frameA.rotation, cA.tip),
  );
  const gripAt: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frameA.position,
    AutoMovieEngineQuaternion.rotateVector(frameA.rotation, cA.grip),
  );
  const hA: IAutoMovieMotionHumanHeld.IHeld = crutchSitPath.held(
    body,
    context.entry.pose,
    injured,
    subject(injured),
    frameA,
    kit.affordances(injured),
  );
  const sat: IAutoMovieHumanLimbReference = prepareHumanLimbReference(
    injured === "left" ? "leftLeg" : "rightLeg",
  )(prepareResolveHumanPosture(body)(entry).pose);

  const plan: IAutoMovieMotionHumanActionPlan = rise.plan({
    ...context,
    params: {},
  });
  const stood: number = kit.at(plan, "standing");
  const off: number = kit.at(plan, "seatOff");
  const risen: IAutoMovieMotionHumanPosture = plan.posture(plan.end);
  const f: IAutoMovieVector3 = crutchSitKit.forward(risen.yaw);
  const ankle: IAutoMovieVector3 =
    (sound === "left" ? risen.limbs.leftLeg : risen.limbs.rightLeg)?.point ??
    risen.root;
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    ankle,
    AutoMovieEngineVector3.scale(
      crutchSitKit.lateral(risen.yaw, injured),
      body.measure.hipHalfWidth,
    ),
  );
  function planted(side: AutoMovieHumanSide): IAutoMovieRigidTransform {
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      { x: centre.x, y: 0, z: centre.z },
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(
          crutchSitKit.lateral(risen.yaw, side),
          body.measure.hipHalfWidth + TRIPOD,
        ),
        AutoMovieEngineVector3.scale(f, TRIPOD),
      ),
    );
    return crutchSitPath.prepareSlid(crutch[side], f)(
      at,
      AutoMovieEngineVector3.add(at, { x: 0, y: 1, z: 0 }),
    );
  }
  const plantedA: IAutoMovieRigidTransform = planted(injured);
  const plantedB: IAutoMovieRigidTransform = planted(sound);

  // Standing, the crutches come upright side by side before the body.
  const uprightA: IAutoMovieRigidTransform = crutchSitKit.gathered(
    kit,
    risen,
    injured,
  );
  const uprightB: IAutoMovieRigidTransform = crutchSitKit.gathered(
    kit,
    risen,
    sound,
  );
  const tipUp: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    uprightA.position,
    AutoMovieEngineQuaternion.rotateVector(uprightA.rotation, cA.tip),
  );
  const gripUp: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    uprightA.position,
    AutoMovieEngineQuaternion.rotateVector(uprightA.rotation, cA.grip),
  );
  const hB: IAutoMovieMotionHumanHeld.IHeld = crutchSitPath.grasped(
    sound,
    crutch[sound],
    uprightB,
    risen.yaw,
    subject(sound),
    kit.affordances(sound),
  );
  const pushed: IAutoMovieHumanLimbGoal | undefined =
    sound === "left" ? entry.limbs.leftArm : entry.limbs.rightArm;
  const goalA: ReturnType<ReturnType<crutchSitKit.IKit["goal"]>> =
    kit.goal(injured)(hA);
  const goalB: ReturnType<ReturnType<crutchSitKit.IKit["goal"]>> =
    kit.goal(sound)(hB);
  const takeAt: IAutoMovieHumanLimbGoal = goalB(uprightB);
  const pushedAt: IAutoMovieHumanLimbGoal = pushed ?? takeAt;
  const reach: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(pushedAt.point, takeAt.point),
  );
  const carry: number = humanTimingTransport(
    Math.max(
      AutoMovieEngineVector3.distance(uprightA.position, plantedA.position),
      AutoMovieEngineVector3.distance(uprightB.position, plantedB.position),
    ),
  );
  const taken: number = Math.max(stood, off + reach);
  const duration: number = taken + carry;
  const slide: ReturnType<typeof crutchSitPath.prepareSlid> =
    crutchSitPath.prepareSlid(cA, f);
  const carriedA: ReturnType<typeof crutchSitPath.prepareCarried> =
    crutchSitPath.prepareCarried(uprightA, plantedA);
  const carriedB: ReturnType<typeof crutchSitPath.prepareCarried> =
    crutchSitPath.prepareCarried(uprightB, plantedB);
  const toTake: ReturnType<ReturnType<typeof crutchSitKit.prepareBlend>> =
    crutchSitKit.prepareBlend(pushedAt)(takeAt);
  const rising: ReturnType<typeof crutchSitKit.prepareLeg> =
    crutchSitKit.prepareLeg(sat, STANDING);
  const slidingTip: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(tip, tipUp);
  const slidingGrip: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(gripAt, gripUp);

  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function posture(t: number): IAutoMovieMotionHumanPosture {
    const clamped: number = Math.min(duration, Math.max(0, t));
    const under: IAutoMovieMotionHumanPosture = plan.posture(
      Math.min(plan.end, clamped),
    );
    const k: number = share(Math.min(1, clamped / stood));
    const injuredArm: IAutoMovieHumanLimbGoal =
      clamped < stood
        ? goalA(
            slide(
              slidingTip(k),
              slidingGrip(k),
            ),
          )
        : goalA(
            clamped < taken ? uprightA : carriedA((clamped - taken) / carry),
          );
    const soundArm: IAutoMovieHumanLimbGoal =
      clamped < off
        ? pushedAt
        : clamped < taken
          ? toTake((clamped - off) / (taken - off))
          : goalB(carriedB((clamped - taken) / carry));
    return kit.write(
      under,
      injured === "left"
        ? { left: injuredArm, right: soundArm }
        : { left: soundArm, right: injuredArm },
      rising(clamped / stood),
    );
  }
  function ratio(t: number): number {
    return Math.min(1, t / duration);
  }
  function grip(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanContactWindow["part"] {
    return side === "left" ? "leftHand" : "rightHand";
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...plan.contacts
      .filter(
        (w: IAutoMovieMotionHumanContactWindow): boolean =>
          w.part !== (injured === "left" ? "leftFoot" : "rightFoot") &&
          w.part !== "leftHand" &&
          w.part !== "rightHand",
      )
      .map(
        (
          w: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...w,
          start: ratio(w.start * plan.end),
          end: w.end >= 1 ? 1 : ratio(w.end * plan.end),
        }),
      ),
    {
      part: grip(injured),
      kind: "grip",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: subject(injured) },
    },
    ...(pushed === undefined
      ? []
      : [
          {
            part: grip(sound),
            kind: "plant" as const,
            start: 0,
            end: ratio(off),
            support: HumanSupportFrame.entered(context),
          },
        ]),
    {
      part: grip(sound),
      kind: "grip",
      start: ratio(taken),
      end: 1,
      support: { kind: "prop", subject: subject(sound) },
    },
  ];
  const events: IAutoMovieMotionEvent[] = [
    ...plan.events.map(
      (e: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...e,
        time: Math.min(duration, e.time),
      }),
    ),
    { name: "taken", time: taken },
    { name: "planted", time: duration },
  ];
  return {
    duration,
    ready: 0,
    posture,
    contacts,
    events,
    holds: [
      { side: injured, prop: subject(injured), start: 1 },
      { side: sound, prop: subject(sound), start: 1 },
    ],
    wears: [],
    base: plan.base,
  };
}

/*
 * The injured leg held off the floor standing, degrees: the crutch walk's
 * three-point gait's hip and knee flexion.
 */
const STANDING: IAutoMovieHumanLimbReference = {
  upper: [30, 0, 0],
  lower: [80, 0, 0],
};

/*
 * How far a crutch tip stands beside and ahead of its foot after a rise,
 * metres: the tripod position (Physiopedia, Crutches).
 */
const TRIPOD: number = 0.15;
