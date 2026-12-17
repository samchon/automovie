import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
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

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { span } from "../action-placement/span";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { readHumanActionPlan } from "../action-preparation/readHumanActionPlan";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { HUMAN_REACH_APPROACH_SCALE } from "../reach/HUMAN_REACH_APPROACH_SCALE";
import type { IPickUpLift } from "./IPickUpLift";
import { admitPickUpLift } from "./admitPickUpLift";
import { planCalibratedPickUpGrasp } from "./planCalibratedPickUpGrasp";
import { prepareClearPickUpCarry } from "./prepareClearPickUpCarry";
import { preparePickUpClearance } from "./preparePickUpClearance";
import { preparePickUpLoad } from "./preparePickUpLoad";
import { preparePickUpReplacement } from "./preparePickUpReplacement";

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
  lifted: ReturnType<typeof admitPickUpLift> = admitPickUpLift(context),
): IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null> {
  if (!lifted.success) return lifted;
  const params: IAutoMovieMotionHumanPickUp.IParams = context.params;
  const side: AutoMovieHumanSide = lifted.value.side;
  const liftPlan: IPickUpLift = lifted.value;
  const calibrated: ReturnType<typeof planCalibratedPickUpGrasp> =
    planCalibratedPickUpGrasp(context, side, liftPlan);
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(lifted.warnings ?? []),
    ...(calibrated.warnings ?? []),
  ];
  if (!calibrated.success)
    return warnings.length === 0 ? calibrated : { ...calibrated, warnings };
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
    const closed: number | undefined = plan.events.find(
      (event) => event.name === "gripClosed",
    )?.time;
    const clearance: ReturnType<typeof preparePickUpClearance> | undefined =
      closed === undefined || closed <= 0 ? undefined : preparePickUpClearance(
        context, side, closed,
        plan.events.find((event) => event.name === "liftOff")?.time ?? closed,
        plan.events.find((event) => event.name === "lifted")?.time ?? closed,
        plan.end,
      );
    const pickup: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"pickup">> =
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [
          { name: "pickup", length: plan.end, fixed: true, event: false },
        ],
      });
    if (!pickup.success)
      return withContactWarnings(pickup, { warnings: findings });
    return withContactWarnings(
      {
        ...pickup,
        value: {
          phases: pickup.value,
          base: prepareHumanPlan(clearance === undefined ? plan : {
            ...plan,
            verifyDisplayed: (prepare, span, translation) => [
              ...(plan.verifyDisplayed?.(prepare, span, translation) ?? []),
              ...(clearance.verifyDisplayed(prepare, span, translation) ?? []).map(
                (error: IAutoMovieMotionError): IAutoMovieMotionError => ({
                  ...error, reason: `calibrated pickup: ${error.reason}`,
                }),
              ),
            ],
          }),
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
  if (!opening.success)
    return prefix.length === 0 ? opening : { ...opening, warnings: prefix };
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
  if (!width.success)
    return beforeCarry.length === 0 ? width : { ...width, warnings: beforeCarry };
  // Where the grip lies as the action enters, the lifted place straight above
  // it, and how far the carrying place lies from there.
  const raised: IAutoMovieVector3 = lifting
    ? AutoMovieCoreVector3.add(taken.position, {
        x: 0,
        y: lift,
        z: 0,
      })
    : taken.position;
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
  if (placement?.success === false)
    return findings.length === 0 ? placement : { ...placement, warnings: findings };
  const carrying: IAutoMovieRigidTransform | undefined = placement?.value;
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
  const target: number = width.value;
  return plan();

  // The aimed reach estimates hand travel. If every clearance repair
  // fails and the original joints already exceed their speed limits,
  // stretch only the free reach. Refit at its new event time and
  // admit the new plan on the same collision and rate checks.
  function plan(
    duration?: { original: number; required: number },
  ): ReturnType<typeof preparePickUp> {
    let required: number | undefined;
    const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<string>, IAutoMovieMotionError, null> =
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [
          {
            name: "reach",
            ...(duration === undefined
              ? { length: { type: "aimed" as const, reach, target } }
              : { length: duration.required, fixed: true }),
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
    if (!clock.success)
      return withContactWarnings(clock, { warnings: findings });
    const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const request: IAutoMovieMotionHumanGrip.IOn<string> = {
      phases,
      target: grip,
      side,
      time: "gripClosed",
      ...(duration === undefined ? {} : {
        [HUMAN_REACH_APPROACH_SCALE]: phases.time("gripClosed") / duration.original,
      }),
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
      (context.entry.base.kind === "standing" ||
        context.entry.base.kind === "seated")
    ) {
      const closeAt: number = phases.time("gripClosed");
      if (closeAt > 0) {
        const load = lifting && context.entry.base.kind === "seated"
          ? preparePickUpLoad(context, side, params.prop, closeAt)
          : undefined;
        const clearance: ReturnType<typeof preparePickUpClearance> = preparePickUpClearance(
          context,
          side,
          closeAt,
          lifting ? phases.time("liftOff") : closeAt,
          lifting ? phases.time("lifted") : closeAt,
          phases.end,
          load,
        );
        const pace = duration === undefined
          ? (seconds: number): void => {
              required = seconds;
            }
          : "paced";
        let position: IAutoMovieVector3 | undefined;
        let direct: ReturnType<typeof gripOn> = clearance.admit(
          base, gripped.value,
          pace,
          carrying === undefined || load === undefined ? undefined : (
            wrist,
            obstacle,
            bones,
          ): void => {
            position = prepareClearPickUpCarry(
              context, side, taken, carrying, wrist.worldPosition, obstacle, bones, load,
            );
          },
        );
        // Refit the transport with the load still upright. A local wrist
        // edit after closure would invalidate the grip and its clearance.
        const last = stages.at(-1);
        if (
          !direct.success &&
          position !== undefined &&
          last?.type === "goal" &&
          last.goal.offset !== undefined
        ) {
          const outward: ReturnType<typeof gripOn> = gripOn(
            context,
            {
              ...request,
              stages: [
                ...stages.slice(0, -1),
                {
                  ...last,
                  goal: {
                    ...last.goal,
                    offset: { ...last.goal.offset, position },
                    freedom: { type: "fixed" },
                  },
                },
              ],
            },
            context.params.use === undefined,
            true,
          );
          if (outward.success) {
            const cleared: ReturnType<typeof gripOn> = clearance.admit(
              base,
              outward.value,
              pace,
            );
            if (cleared.success) {
              gripped = outward;
              direct = cleared;
            }
          }
        }
        if (!direct.success) {
          if (
            !direct.errors.every((error: IAutoMovieMotionError): boolean => error.kind === "reach")
          )
            return withContactWarnings(direct, gripped, { warnings: findings });
          retry = "obstruction";
        }
        gripped = withContactWarnings(direct, gripped);
      }
    }
    if (retry === "obstruction" && required !== undefined)
      return plan({ original: phases.time("gripClosed"), required });
    if (retry !== undefined && !gripped.success) {
      // Each stance's plan is resolved as it is planned, so a stance whose
      // trajectory its preparation refuses leaves the next one to try.
      const cleared: ReturnType<typeof preparePickUpReplacement> =
        planCalibratedPickUpGrasp(
          context,
          side,
          liftPlan,
          retry,
          preparePickUpReplacement,
        );
      let rejected: readonly IAutoMovieMotionError[] = cleared.success
        ? []
        : cleared.errors;
      if (cleared.success && cleared.value !== undefined) {
        const replacement: ReturnType<typeof preparePickUp> = fromTrajectory(
          cleared.value,
          [...warnings, ...(cleared.warnings ?? [])],
        );
        if (replacement.success) return replacement;
        rejected = replacement.errors;
      }
      // A stationary alternative that only lacks time is a candidate for
      // preparePaceHumanMotion. Keep its single error by identity so the
      // handover can identify the group and whether its clock can stretch.
      // The direct path's obstruction concerns a different trajectory.
      if (rejected.length === 1) {
        const timing: ReturnType<typeof span> = span(rejected[0]);
        if (timing !== undefined && timing.needs > timing.had)
          return withContactWarnings(
            { success: false, value: null, errors: [rejected[0]!] },
            gripped, cleared, { warnings: findings },
          );
      }
      if (rejected.length !== 0)
        gripped = {
          ...gripped,
          errors: [
            ...gripped.errors,
            ...rejected.map((
              error: IAutoMovieMotionError,
            ): IAutoMovieMotionError => ({
              ...error, reason: `calibrated pickup retry: ${error.reason}`,
            })),
          ],
        };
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
}
