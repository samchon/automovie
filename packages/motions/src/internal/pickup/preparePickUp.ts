import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { readHumanActionPlan } from "../action-preparation/readHumanActionPlan";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareArm as auditArmTangle } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { IPickUpLift } from "./IPickUpLift";
import { planCalibratedPickUpGrasp } from "./planCalibratedPickUpGrasp";
import { resolvePickUpLift } from "./resolvePickUpLift";

/**
 * Reaching for a prop's grip, grasping it, lifting it clear and bringing it in
 * to carry.
 *
 * The hand takes the prop's grip affordance (`AutoMovieMotionHumanGrip.on`):
 * the reach-to-grasp transport aimed at the grip's width, the digits closing
 * on its solids, and custody of the prop from the closure, so the hand keeps
 * it through later actions until a put down or a hand over takes it. A grip
 * beyond the standing arm is reached by the reach's recourse: the body lowers
 * (a lean at a counter, a stoop or a squat for a low grip), turns, and takes a
 * step, and straightens again with the prop. After the load phase that
 * precedes lift-off (Johansson and Westling 1984, Exp. Brain Res. 56:550) the
 * prop rises `lift` metres straight up clear of its support, and is then
 * brought in to the carrying place at the side, the elbow flexed and the
 * forearm ahead (the `carry` place), where a walk or a run carries it. It is
 * carried upright: it keeps its up on the vertical as it was lifted, turning
 * only about the vertical as the arm carries it most comfortably, so a cup
 * carried to the side stays level.
 *
 * A second hand steadies a prop the other already carries: it takes the grip
 * without a lift and leaves the prop where the carrying hand holds it. A pick
 * up with a lift of 0 likewise takes the hold where the prop rests, as each
 * hand takes one handle of a carton before a two-handed carry.
 *
 * Events: `gripClosed`, `liftOff`, `lifted`, `upright` as the prop is carried.
 * A pick up cut into a stand before `gripClosed` abandons the reach; after
 * `lifted` it continues into a stand, a walk, a put down or a hand over.
 *
 * Refusals: `parameter` on `lift` for a negative lift, and for a lift asked of
 * a second hand on a prop the other carries; the grip's refusals of a missing
 * affordance, a prop without solids, a grasp no use serves and a grip out of
 * reach.
 */
export function preparePickUp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  widthOf: (
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IWidth,
  ) => IAutoMovieResult<number, IAutoMovieMotionError, null>,
  gripOn: (
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IOn<string>,
    verifyAcquisition: boolean,
    retainSteadyGrip: boolean,
  ) => IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>,
): IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null> {
  const params: IAutoMovieMotionHumanPickUp.IParams = context.params;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    params.hand,
  );
  const lifted: ReturnType<typeof resolvePickUpLift> = resolvePickUpLift(
    context,
    side,
  );
  if (!lifted.success) return lifted;
  const liftPlan: IPickUpLift = lifted.value;
  const calibrated: ReturnType<typeof planCalibratedPickUpGrasp> =
    planCalibratedPickUpGrasp(context, side, liftPlan);
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(lifted.warnings ?? []),
    ...(calibrated.warnings ?? []),
  ];
  if (!calibrated.success) return warnings.length === 0 ? calibrated : { ...calibrated, warnings };
  function fromTrajectory(
    action: NonNullable<typeof calibrated.value>,
    previous: readonly IAutoMovieMotionError[],
  ): ReturnType<typeof preparePickUp> {
    const placed: ReturnType<typeof readHumanActionPlan> = readHumanActionPlan(
      action,
      context,
    );
    const findings: readonly IAutoMovieMotionError[] = [
      ...previous,
      ...(placed.warnings ?? []),
    ];
    if (!placed.success) return { ...placed, value: null, warnings: findings };
    const plan: typeof placed.value = placed.value;
    const pickup: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"pickup">> =
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [
          { name: "pickup", length: plan.end, fixed: true, event: false },
        ],
      });
    if (!pickup.success) return withContactWarnings(pickup, { warnings: findings });
    return withContactWarnings(
      {
        ...pickup,
        value: {
          phases: pickup.value,
          base: prepareHumanPlan(plan),
          parts: [],
          decisive: "gripClosed",
        },
      },
      { warnings: findings },
    );
  }
  if (calibrated.value !== undefined)
    return fromTrajectory(calibrated.value, warnings);
  const lift: number = liftPlan.height;
  const loading: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "grip.load" });
  // A grip taken with no lift (a steadying hand, or a hold taken where the
  // prop rests, as both hands take a carton) leaves the prop where it is.
  const lifting: boolean = lift > 0;
  const grip: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: params.prop,
    site: params.handle,
  };
  const opening: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasureFrame>> =
    AutoMovieMotionHumanReach.prepareMeasureFrame(context, {
      limb: side === "left" ? "leftArm" : "rightArm",
      side,
      target: grip,
    })(0);
  const prefix: readonly IAutoMovieMotionError[] = [
    ...warnings,
    ...(opening.warnings ?? []),
  ];
  if (!opening.success) return prefix.length === 0 ? opening : { ...opening, warnings: prefix };
  const { measured, frame: taken }: IAutoMovieMotionHumanReach.IMeasuredFrame = opening.value;
  const reach: number = measured.travel;
  const width: ReturnType<typeof widthOf> = widthOf(context, {
    target: grip,
    side,
  });
  const beforeCarry: readonly IAutoMovieMotionError[] = [
    ...prefix,
    ...(width.warnings ?? []),
  ];
  if (!width.success) return beforeCarry.length === 0 ? width : { ...width, warnings: beforeCarry };
  // Where the grip lies as the action enters, the lifted place straight above
  // it, and how far the carrying place lies from there.
  const raised: IAutoMovieVector3 = AutoMovieCoreVector3.add(taken.position, {
    x: 0,
    y: lift,
    z: 0,
  });
  const carry: IAutoMovieMotionFrameTarget = {
    type: "place",
    name: "carry",
    side,
  };
  const placement: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> | undefined =
    lifting
      ? AutoMovieMotionHumanFrame.prepareAt(context, { target: carry })(0)
      : undefined;
  const findings: readonly IAutoMovieMotionError[] = [
    ...beforeCarry,
    ...(placement?.warnings ?? []),
  ];
  if (placement?.success === false) return findings.length === 0 ? placement : { ...placement, warnings: findings };
  const carrying: IAutoMovieRigidTransform | undefined = placement?.value;
  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<string>, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "reach",
          length: { type: "aimed", reach, target: width.value },
          event: false,
        },
        {
          name: "gripClosed",
          length: loading.value,
          still: true,
          // Grip.on publishes the closure; the clock only places it.
          event: false,
        },
        ...(carrying === undefined
          ? []
          : [
              // The held prop is carried onto a goal, the raised place and
              // then the carrying place, so each move takes the performer's
              // aimed time to a point (Fitts, `AutoMovieMotionHumanVariation
              // .accuracy`), as its submovements are timed; a free hand's
              // transport time gave a held 178 mm carry under half of it.
              {
                name: "liftOff",
                length: { type: "aimed" as const, reach: lift, target: 0 },
              },
              {
                name: "lifted",
                length: {
                  type: "aimed" as const,
                  reach: AutoMovieCoreVector3.length(
                    AutoMovieCoreVector3.subtract(carrying.position, raised),
                  ),
                  target: 0,
                },
              },
            ]),
      ],
      names: lifting
        ? { end: "upright" }
        : { gripClosed: "lifted", end: "upright" },
    });
  if (!clock.success) return withContactWarnings(clock, { warnings: findings });
  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  const stages: IAutoMovieMotionHumanReach.IStage<string>[] = carrying === undefined
    ? []
    : [
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: params.prop, site: params.handle },
            // The load phase holds the prop on its support: it leaves it
            // only at the lift-off.
            target: { type: "world", transform: taken },
            align: "frame",
          },
          start: "liftOff",
        },
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: params.prop, site: params.handle },
            // Straight up, the grip's attitude kept.
            target: {
              type: "world",
              transform: { position: raised, rotation: taken.rotation },
            },
            align: "frame",
          },
          start: "lifted",
        },
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: params.prop, site: params.handle },
            // Brought in upright: the prop keeps its up on the vertical as it
            // was lifted, so an open container carried to the side spills
            // nothing, and its turn about the vertical is free, which the arm
            // takes as it carries most comfortably. The angle between the prop's up and
            // the world's is held at zero, the turn about the vertical left
            // free (Drake a09e193,
            // `multibody/inverse_kinematics/angle_between_vectors_constraint.h`).
            target: carry,
            offset: {
              position: { x: 0, y: 0, z: 0 },
              rotation: AutoMovieCoreQuaternion.multiply(
                AutoMovieCoreQuaternion.inverse(carrying.rotation),
                taken.rotation,
              ),
            },
            align: "frame",
            freedom: {
              type: "cylinder",
              axis: AutoMovieCoreQuaternion.rotateVector(
                AutoMovieCoreQuaternion.inverse(taken.rotation),
                { x: 0, y: 1, z: 0 },
              ),
            },
          },
          start: "end",
        },
      ];
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const request: IAutoMovieMotionHumanGrip.IOn<string> = {
    phases,
    target: grip,
    side,
    time: "gripClosed",
    ...(params.along === undefined ? {} : { along: params.along }),
    ...(params.use === undefined ? {} : { use: params.use }),
    stages,
  };
  let gripped: ReturnType<typeof gripOn> = gripOn(
    context,
    request,
    context.params.use === undefined,
    true,
  );
  // A floor ball may need a deeper stance than the direct wrist can reach.
  // Preserve every other refusal and only replace a complete physical grasp.
  let retry: "reach" | "obstruction" | undefined =
    !gripped.success && gripped.errors.every((error) => error.kind === "reach")
      ? "reach"
      : undefined;
  if (
    gripped.success &&
    context.carrier === undefined &&
    (context.entry.base.kind === "standing" || context.entry.base.kind === "seated")
  ) {
    const closeAt: number = phases.time("gripClosed");
    if (closeAt > 0) {
      const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
        prepareAssembleHumanPosture(context.body);
      const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
        context.body,
      );
      const mine: readonly boolean[] =
        side === "left"
          ? context.body.tangle.arms.left
          : context.body.tangle.arms.right;
      const segments: AutoMovieHumanoidBone[] = [];
      const obstacles: AutoMovieHumanoidBone[] = [];
      for (let index: number = 0; index < context.body.tangle.parts.length; ++index)
        (mine[index] ? segments : obstacles).push(
          context.body.tangle.parts[index]!.bone,
        );
      const tangle: ReturnType<typeof auditArmTangle> = auditArmTangle(
        context.body,
        side,
        {
          segments,
          obstacles,
          allowance: AutoMovieCoreFilmTolerance.SELF,
        },
      );
      // The next action inherits the last displayed arm. A clear approach
      // alone says nothing about the carried wrist as the body straightens.
      const instants: Set<number> = new Set([
        closeAt / 4, closeAt / 2, 3 * closeAt / 4, closeAt,
        ...(lifting ? [phases.time("liftOff"), phases.time("lifted")] : []),
        phases.end,
      ]);
      function inspect(part: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof gripOn> {
        const sample: ReturnType<typeof prepareHumanBeneathObservation> =
          prepareHumanBeneathObservation(
            AutoMovieMotionHumanAuthoring.over(context, [base, part]),
            phases.end,
          );
        for (const time of instants) {
          const observed: ReturnType<typeof sample> = sample(
            humanOutgoingTrackSecond(time, phases.end),
          );
          if (!observed.success) return observed;
          const excess: number = tangle(
            bones(assemble(observed.value).pose),
            undefined,
            (degrees: number): boolean => degrees > 0,
          );
          if (excess > 0)
            return refuseHumanMotion({
              kind: "reach",
              axis: "arm",
              value: excess,
              reason: `the ${side} arm crosses the body during the pickup at ${time} s`,
              fix: "move the prop clear of the body or use the other hand",
            }, context.offset + time);
        }
        return { success: true, value: part };
      }
      const direct: ReturnType<typeof inspect> = inspect(gripped.value);
      if (!direct.success) {
        if (!direct.errors.every((error: IAutoMovieMotionError): boolean => error.kind === "reach"))
          return withContactWarnings(direct, gripped, { warnings: findings });
        // Preserve the grip target and clock. The strain pole accounts for
        // joint reserve and the trunk instead of following the entered elbow.
        const other: ReturnType<typeof gripOn> = gripOn(
          context,
          { ...request, elbow: { type: "strain" } },
          context.params.use === undefined,
          true,
        );
        if (other.success && inspect(other.value).success) gripped = other;
        else {
          retry = "obstruction";
          gripped = withContactWarnings(direct, gripped);
        }
      }
    }
  }
  if (retry !== undefined) {
    const cleared: ReturnType<typeof planCalibratedPickUpGrasp> =
      planCalibratedPickUpGrasp(context, side, liftPlan, retry);
    if (
      cleared.success &&
      cleared.value?.contact !== undefined &&
      cleared.value.events.some((event) => event.name === "gripClosed")
    ) {
      const replacement: ReturnType<typeof preparePickUp> = fromTrajectory(
        cleared.value,
        [...warnings, ...(cleared.warnings ?? [])],
      );
      if (replacement.success) return replacement;
    }
  }
  const value: IAutoMovieMotionHumanAuthoring.IPrepareResult = {
    phases,
    base: {
      ...base,
      defaults: [...base.defaults, ...liftPlan.defaults, loading.use],
    },
    parts: [gripped],
    decisive: "gripClosed",
  };
  return withContactWarnings({ ...clock, value }, { warnings: findings });
}
