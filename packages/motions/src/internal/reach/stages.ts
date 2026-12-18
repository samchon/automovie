import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { defaultsValue } from "../defaults/defaultsValue";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "../reach-placement/IHumanReachTrajectoryGoal";
import type { IHumanReachTrajectoryHold } from "../reach-placement/IHumanReachTrajectoryHold";
import { joinHumanLimbGoals } from "../reach-placement/joinHumanLimbGoals";
import { observeHumanReach } from "../reach-placement/observeHumanReach";
import { prepareHumanReachTrajectory } from "../reach-placement/prepareHumanReachTrajectory";
import { readHumanReachEndBone as endBone } from "../reach-placement/readHumanReachEndBone";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { measureFrameTargetDistance } from "../reference-frames/measureFrameTargetDistance";
import { humanStrokeArm } from "../repeat-placement/humanStrokeArm";
import { humanReachVariationScatter } from "../seeded-variation/reach/humanReachVariationScatter";
import { prepareHumanReachVariationAimed } from "../seeded-variation/reach/prepareHumanReachVariationAimed";
import { humanTraceExtremes } from "../trace-placement/humanTraceExtremes";
import { prepareHumanTraceContacts } from "../trace-placement/prepareHumanTraceContacts";
import type { IHumanTracePathSpan } from "../trace-timing/IHumanTracePathSpan";
import type { IHumanTraceTimed } from "../trace-timing/IHumanTraceTimed";
import { prepareHumanTraceSurfaceSpans } from "../trace-timing/prepareHumanTraceSurfaceSpans";
import { prepareHumanTraceTimed } from "../trace-timing/prepareHumanTraceTimed";
import { readHumanTraceSurfaceStops } from "../trace-timing/readHumanTraceSurfaceStops";
import { HUMAN_REACH_APPROACH_SCALE } from "./HUMAN_REACH_APPROACH_SCALE";
import { HUMAN_REACH_WITHDRAWAL } from "./HUMAN_REACH_WITHDRAWAL";
import type { IStageLeft } from "./IStageLeft";
import type { ITrajectory } from "./ITrajectory";
import type { ITrajectoryKey } from "./ITrajectoryKey";
import { preparePlacedReachArm } from "./preparePlacedReachArm";
import { straight } from "./straight";

/**
 * The goal stages of an arm or a leg as one trajectory: validated in clock order,
 * each goal stage read with its setback before and its retreat after.
 */
export function stages(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanReach.IArm<string>,
    "phases" | "stages" | "start" | "back" | "keep"
  >,
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  shape: IAutoMovieMotionHumanHand.Shape,
  entry: IAutoMovieVector3,
  uses: IAutoMovieMotionHumanDefault.IUse[],
  variations: IAutoMovieMotionHumanVariation.IUse[],
  reader: (
    goal: Omit<IHumanReachTrajectoryGoal, "bend">,
  ) => IAutoMovieResult<HumanReachTrajectoryRead, IAutoMovieMotionError, null>,
  entryRotation?: IAutoMovieQuaternion,
): IAutoMovieResult<ITrajectory, IAutoMovieMotionError, null> {
  const phases: IAutoMovieMotionHumanPhases<string> = props.phases;
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  if (props.stages.length === 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "stages",
      value: [],
      reason: "a reach needs at least one stage to move through",
      fix: "list the goals the limb reaches, in clock order",
    });
  const start: number = props.start === undefined
    ? 0
    : phases.time(props.start);
  const back: number | undefined =
    props.back === undefined ? undefined : phases.time(props.back);
  let contactKeys: Set<number> | undefined;
  let fixedWristKeys: Set<number> | undefined;
  const warnings: IAutoMovieMotionError[] = [];
  function prepareGoal(
    goal: Omit<IHumanReachTrajectoryGoal, "bend">,
  ): ReturnType<typeof reader> {
    const prepared: ReturnType<typeof reader> = reader(goal);
    warnings.push(...(prepared.warnings ?? []));
    return prepared;
  }
  /** A straight stretch in metres; a distance in body measures is this subject's. */
  function metres(
    axis: string,
    length: IAutoMovieMotionHumanEffectorGoal["setback"],
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    if (length === undefined) return { success: true, value: 0 };
    if (typeof length === "number") return { success: true, value: length };
    const measured: IAutoMovieResult<number, IAutoMovieMotionError, null> =
      measureFrameTargetDistance(context, axis, length);
    if (measured.success) warnings.push(...(measured.warnings ?? []));
    return measured;
  }
  /**
   * Whether two neighbouring stages may share one instant. A stroke or a trace
   * is joined to the stages around it, so it opens at the very instant the one
   * before is left. Two goals need time to move between them.
   */
  function joins(i: number): boolean {
    const before: IAutoMovieMotionHumanReach.IStage<string> | undefined =
      props.stages[i - 1];
    const after: IAutoMovieMotionHumanReach.IStage<string> | undefined =
      props.stages[i];
    return (
      before !== undefined &&
      after !== undefined &&
      [before, after].some(
        ({ type }: IAutoMovieMotionHumanReach.IStage<string>): boolean =>
          type === "stroke" || type === "trace",
      )
    );
  }
  /** Refuse two joined stages that no one pose of the limb meets at their instant. */
  function admitJoint(
    i: number,
    time: number,
    before: HumanReachTrajectoryRead,
    after: HumanReachTrajectoryRead,
  ): IAutoMovieResult<null, IAutoMovieMotionError, null> {
    const left: ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>> =
      observeHumanReach(before.material?.(time)?.read ?? before, posture, time);
    if (!left.success) return left;
    const opened: ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>> =
      observeHumanReach(after.material?.(time)?.read ?? after, posture, time);
    if (!opened.success) return opened;
    const gap: ReturnType<typeof joinHumanLimbGoals> = joinHumanLimbGoals(
      left.value,
      opened.value,
    );
    return gap === null
      ? { success: true, value: null }
      : refuseHumanMotion({
          kind: "parameter",
          axis: "stages",
          value: `${i}: ${props.stages[i]!.start}`,
          reason: `stage ${i} opens ${gap.distance} m and ${gap.turn} degrees from how the stage before it ends, its elbow or knee ${gap.bend} m away, at the same instant ${time} s`,
          fix: "open the stage where the one before ends, or give the limb time to move between them",
        });
  }
  // Each stage leaves the second it ends at, the effector it moved and what it
  // adds to the trajectory to the next.
  const staged: IStageLeft | IAutoMovieResult.IFailure<null, IAutoMovieMotionError> =
    props.stages.reduce<IStageLeft | IAutoMovieResult.IFailure<null, IAutoMovieMotionError>>(
    (
      left,
      stage: IAutoMovieMotionHumanReach.IStage<string> & {
        [HUMAN_REACH_WITHDRAWAL]?: IAutoMovieMotionHumanEffectorGoal;
        [HUMAN_REACH_APPROACH_SCALE]?: number;
      },
      i: number,
    ) => {
      if ("success" in left) return left;
      const { previous, effector, holds } = left;
      const last: boolean = i === props.stages.length - 1;
      if (stage.type === "stroke") {
        const begins: number = phases.time(stage.start);
        const ends: number = phases.time(stage.end);
        const next: number = last
          ? (back ?? phases.end)
          : phases.time(props.stages[i + 1]!.start);
        if (
          !(
            (previous < begins || (joins(i) && previous === begins)) &&
            begins < ends &&
            (ends < next ||
              (joins(i + 1) && ends === next) ||
              (last && back === undefined))
          )
        )
          return refuseHumanMotion({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.start}-${stage.end}`,
            reason: `stroke stage ${i} is out of clock order: it runs from ${begins} s to ${ends} s, after ${previous} s and before ${next} s`,
            fix: "list the stages in clock order, each started after the one before is left",
          });
        const stroke = humanStrokeArm(
          context,
          {
            stroke: stage.stroke,
            ...((stage.effector ?? effector) === undefined
              ? {}
              : { effector: (stage.effector ?? effector)! }),
            count: stage.count,
            start: begins,
            end: ends,
            ...(stage.events === undefined ? {} : { events: stage.events }),
            ...(stage.envelope === undefined
              ? {}
              : { envelope: stage.envelope }),
            ...(holds.length === 0 ? {} : { base: holds.at(-1)!.read }),
            reader: (goal: IAutoMovieMotionHumanEffectorGoal) =>
              reader({
                side,
                goal,
                shape,
                opening: begins,
                contact: begins,
                back: 0,
                uses,
                variations,
              }),
          },
        );
        if (stroke.warnings !== undefined) warnings.push(...stroke.warnings);
        if (!stroke.success) return stroke;
        const stroked: typeof stroke.value = stroke.value;
        const from: IHumanReachTrajectoryHold | undefined = holds.at(-1);
        if (from !== undefined && previous === begins) {
          const joint: ReturnType<typeof admitJoint> =
            admitJoint(i, begins, from.read, stroked.hold.read);
          if (!joint.success) return joint;
        }
        variations.push(...stroked.variations);
        uses.push(...stroked.uses);
        return {
          ...left,
          previous: ends,
          holds: [...holds, stroked.hold],
          events: [...left.events, ...stroked.events],
          rests: [...left.rests, ...stroked.stops],
        };
      }
      if (stage.type === "trace") {
        const begins: number = phases.time(stage.start);
        const ends: number = phases.time(stage.end);
        const next: number = last
          ? (back ?? phases.end)
          : phases.time(props.stages[i + 1]!.start);
        // A trace may open the instant the stage before it is left: that stage
        // ends at rest and the path leaves at rest, so the two join.
        const prior: IAutoMovieMotionHumanReach.IStage<string> | undefined =
          props.stages[i - 1];
        if (
          !(
            (previous < begins || (joins(i) && previous === begins)) &&
            begins < ends &&
            (ends < next ||
              (joins(i + 1) && ends === next) ||
              (last && back === undefined))
          )
        )
          return refuseHumanMotion({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.start}-${stage.end}`,
            reason: `trace stage ${i} is out of clock order: it runs from ${begins} s to ${ends} s, after ${previous} s and before ${next} s`,
            fix: "list the stages in clock order, each started after the one before is left",
          });
        const tracer: IAutoMovieMotionHumanEffector | undefined =
          stage.effector ?? effector;
        if (tracer === undefined)
          return refuseHumanMotion({
            kind: "parameter",
            axis: `stages[${i}].effector`,
            value: "trace",
            reason: `trace stage ${i} names no point that traces, and no goal stage before it names one`,
            fix: "name the effector on the trace stage, or bring the effector onto the path's start with a goal stage first",
          });
        const trace: ReturnType<typeof prepareHumanTraceTimed> = prepareHumanTraceTimed(
          context,
          {
            path: stage.path,
            frame: stage.frame,
            start: begins,
            end: ends,
            axis: `stages[${i}].end`,
            label: stage.end,
            ...(stage.times === undefined
              ? {}
              : { times: stage.times.map((instant: string): number => phases.time(instant)) }),
          },
        );
        if (trace.warnings !== undefined) warnings.push(...trace.warnings);
        if (!trace.success) return trace;
        const traced: IHumanTraceTimed = trace.value;
        uses.push(...traced.uses);
        if (traced.size.use !== undefined) variations.push(traced.size.use);
        const first: IAutoMovieVector3 = traced.local(begins);
        const spans: readonly IHumanTracePathSpan[] =
          prepareHumanTraceSurfaceSpans(traced)(begins, ends);
        const align: IAutoMovieMotionHumanEffectorGoal["align"] =
          stage.align ??
          (stage.effector === undefined && prior?.type === "goal"
            ? (prior.goal.align ??
              (prior.goal.target.type === "site" ? "contact" : "frame"))
            : "frame");
        // The effector held on the path's first point the way a goal holds
        // it, then carried rigidly along the path in the frame: the path lies
        // in the frame, so every point of it turns the effector as the first
        // point does, and the goal's point and bend move by the path's step,
        // stated in the frame's own axes; the goal sample removes the turn the
        // effector frame lays on the hand before it carries the step.
        function traceStep(t: number): IAutoMovieVector3 {
          return AutoMovieCoreVector3.subtract(traced.local(t), first);
        }
        const opened: ReturnType<typeof prepareGoal> = prepareGoal({
          trace: traceStep,
          side,
          goal: {
            effector: tracer,
            align,
            target: {
              type: "offset",
              of: stage.frame,
              transform: {
                position: first,
                rotation: AutoMovieCoreQuaternion.identity(),
              },
            },
            ...(stage.contact === undefined ? {} : { freedom: stage.contact }),
          },
          shape,
          opening: begins,
          contact: begins,
          back: 0,
          uses,
          variations,
        });
        if (!opened.success) return opened;
        const from: IHumanReachTrajectoryHold | undefined = holds.at(-1);
        if (from !== undefined && previous === begins && prior?.type !== "goal") {
          const joint: ReturnType<typeof admitJoint> =
            admitJoint(i, begins, from.read, opened.value);
          if (!joint.success) return joint;
        }
        const hold: IHumanReachTrajectoryHold = {
          start: begins,
          end: ends,
          read: opened.value,
        };
        return {
          ...left,
          previous: ends,
          effector: tracer,
          holds: [...holds, hold],
          rests: [...left.rests, ...readHumanTraceSurfaceStops(spans, begins, ends)],
          contacts:
            stage.contact === undefined
              ? left.contacts
              : [
                  ...left.contacts,
                  ...prepareHumanTraceContacts(
                    stage.frame,
                    endBone(limb === "arm", side === "left"),
                  )(spans, phases.end),
                ],
          traces: [
            ...left.traces,
            {
              index: i,
              frame: stage.frame,
              effector: tracer,
              start: begins,
              end: ends,
              points: humanTraceExtremes(traced),
              count: traced.points.length,
            },
          ],
        };
      }
      if (stage.type !== "goal") return left;
      const reachTime: number = phases.time(stage.start);
      const leaveTime: number =
        stage.end === undefined
          ? last && back === undefined
            ? phases.end
            : reachTime
          : phases.time(stage.end);
      const next: number = last
        ? (back ?? phases.end)
        : phases.time(props.stages[i + 1]!.start);
      // Each stage is reached after the one before is left, and left before
      // the next is reached or the limb is back; a last stage the limb stays
      // on holds to the action's end.
      // A stroke or a trace may open the instant this goal is left, and this
      // goal may be reached the instant one ends.
      const joined: boolean = joins(i + 1) && leaveTime === next;
      const continues: boolean = joins(i) && previous === reachTime;
      // A held item's first zero-length key can record the hand as entered.
      // It cannot introduce an instantaneous change of wrist pose.
      const enteredKey: boolean =
        i === 0 &&
        reachTime === start &&
        leaveTime === start &&
        stage.goal.effector.type === "held" &&
        (stage.goal.setback ?? 0) === 0 &&
        entryRotation !== undefined;
      // A first goal held from the action's start keeps the limb where it was
      // entered (a guard taken before the action), admitted below only where
      // the entered effector already stands on it.
      const entered: boolean =
        i === 0 && reachTime === start && previous === start && !enteredKey;
      const ordered: boolean =
        (previous < reachTime || enteredKey || continues || entered) &&
        reachTime <= leaveTime &&
        (leaveTime < next || joined || (last && back === undefined));
      if (!ordered)
        return refuseHumanMotion({
          kind: "parameter",
          axis: "stages",
          value: `${i}: ${stage.start}${stage.end === undefined ? "" : `-${stage.end}`}`,
          reason: `stage ${i} is out of clock order: it is reached at ${reachTime} s and left at ${leaveTime} s, after ${previous} s and before ${next} s`,
          fix: "list the stages in clock order, each reached after the one before is left",
        });
      const goal: Omit<IHumanReachTrajectoryGoal, "bend" | "back"> = {
        side,
        goal: stage.goal,
        shape,
        opening: reachTime,
        contact: reachTime,
        uses,
        variations,
      };
      // A distance in body measures is read in metres once, for this subject.
      const setbackRead: IAutoMovieResult<number, IAutoMovieMotionError, null> =
        metres(`stages[${i}].goal.setback`, stage.goal.setback);
      if (!setbackRead.success) return setbackRead;
      const retreatRead: IAutoMovieResult<number, IAutoMovieMotionError, null> =
        metres(`stages[${i}].goal.retreat`, stage.goal.retreat);
      if (!retreatRead.success) return retreatRead;
      const setback: number = setbackRead.value;
      const retreat: number = retreatRead.value;
      // Only a bare palm with unrestricted spin can incline before bearing.
      // Drake a09e1934c7ef, AngleBetweenVectorsConstraint. At a clearance
      // key the palm still faces the receiver (the forward hemisphere).
      // The move closes that cone at contact and opens it after release.
      const freedom: IAutoMovieMotionHumanEffectorGoal["freedom"] = stage.goal.freedom;
      const normal: IAutoMovieVector3 | undefined =
        (setback > 0 || retreat > 0) &&
        props.keep?.onPartner !== undefined && stage.touch === true &&
        stage.goal.effector.type === "hand" &&
        (stage.goal.effector.surface ?? "palm") === "palm" &&
        freedom?.type === "slab" && freedom.turn === undefined &&
        freedom.of === undefined && freedom.bias === undefined
          ? freedom.normal
          : undefined;
      const clearGoal: IAutoMovieMotionHumanEffectorGoal = normal === undefined
        ? stage.goal
        : { ...stage.goal, freedom: { type: "cone", axis: normal, from: 0, to: 90 } };
      // A free reach paced to its joints keeps the final approach at the
      // same fraction of its transport. Keeping that inset fixed in seconds
      // would preserve the very peak the longer reach was meant to remove.
      const approachScale = stage[HUMAN_REACH_APPROACH_SCALE] ?? 1;
      const aimedFrom: number =
        reachTime - Math.min(straight(setback) * approachScale, (reachTime - previous) / 2);
      // A goal that continues a path is already reached: nothing approaches it.
      const approach: ReturnType<typeof prepareGoal> | undefined = setback > 0 && !continues
        ? prepareGoal({ ...goal, goal: clearGoal, back: setback })
        : undefined;
      if (approach !== undefined && !approach.success) return approach;
      const approached: readonly IHumanReachTrajectoryHold[] = approach === undefined
        ? holds
        : [...holds, {
            start: aimedFrom,
            end: aimedFrom,
            read: approach.value,
            ...(normal === undefined ? {} : { approaching: normal }),
          }];
      // The aimed move into the goal and its endpoint vary with the
      // performer, judged from where the trajectory stands before it on the
      // entry posture; the goal itself was judged on its nominal place.
      const planned: ReturnType<typeof prepareGoal> = prepareGoal({ ...goal, back: 0 });
      if (!planned.success) return planned;
      const nominal: HumanReachTrajectoryRead = planned.value;
      const held: IHumanReachTrajectoryHold | undefined = approached.at(-1);
      if (continues && held !== undefined) {
        const joint: ReturnType<typeof admitJoint> =
          admitJoint(i, reachTime, held.read, nominal);
        if (!joint.success) return joint;
      }
      type IGoalRead = ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>>;
      const preceding: IGoalRead | undefined = held === undefined
        ? undefined : observeHumanReach(
            held.read.material?.(held.end)?.read ?? held.read, posture, held.end,
          );
      warnings.push(...(preceding?.warnings ?? []));
      if (preceding !== undefined && !preceding.success) return preceding;
      const before: IAutoMovieVector3 = preceding?.value.point ?? entry;
      // Only a box projects a direction onto the axes of the target.
      const tolerance: typeof stage.goal.tolerance = stage.goal.tolerance;
      let rotation: IAutoMovieQuaternion = IDENTITY;
      function orient(axes: IAutoMovieQuaternion): void {
        rotation = axes;
      }
      const target: ReturnType<NonNullable<HumanReachTrajectoryRead["material"]>> =
        nominal.material?.(reachTime);
      const reached: IGoalRead = observeHumanReach(
        target?.read ?? nominal, posture, reachTime,
        tolerance?.position === undefined || tolerance.position.type === "ball" ? undefined : orient,
      );
      warnings.push(...(reached.warnings ?? []));
      if (!reached.success) return reached;
      const reachedGoal: IAutoMovieHumanLimbGoal = reached.value;
      const arrival: IAutoMovieVector3 = reachedGoal.point;
      if (enteredKey && entryRotation !== undefined) {
        const gap: number = AutoMovieCoreVector3.distance(entry, arrival);
        const turns: boolean =
          reachedGoal.rotation !== undefined &&
          AutoMovieCoreQuaternion.angle(entryRotation, reachedGoal.rotation) *
            (180 / Math.PI) > AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE;
        if (gap > AutoMovieCoreFilmTolerance.REFINEMENT || turns)
          return refuseHumanMotion({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.start}`,
            reason: "the first held key at the action start changes the entered wrist pose",
            fix: "use the entered pose for this key or schedule time to reach it",
          });
      }
      if (entered) {
        const gap: number = AutoMovieCoreVector3.distance(entry, arrival);
        const turn: number =
          entryRotation === undefined || reachedGoal.rotation === undefined
            ? 0
            : AutoMovieCoreQuaternion.angle(entryRotation, reachedGoal.rotation) *
              (180 / Math.PI);
        if (gap > AutoMovieCoreFilmTolerance.SITE || turn > AutoMovieCoreFilmTolerance.SITE_ATTITUDE)
          return refuseHumanMotion({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.start}`,
            reason: `stage ${i} is held from the action's start, but the entered ${limb} stands ${gap.toFixed(3)} m and ${turn.toFixed(1)} degrees from it`,
            fix: "raise the guard first, or give the guard a ready instant",
          }, context.offset + start, arrival);
      }
      // A touch is met exactly at its instant: its endpoint draws no scatter,
      // and the arm planner meets the site there to the touch's precision
      // (`IAutoMovieHumanLimbGoal.touch`), so two hands meeting at one shared
      // contact meet each other, not each its own region of it.
      const touch: boolean = stage.touch === true;
      // A seated prop keeps its exact bearing until the hand releases it.
      const seated: boolean = touch && stage.goal.effector.type === "held" &&
        stage.goal.track === "frozen" && stage.goal.freedom?.type === "fixed";
      if (stage.fixedWrist === true) {
        if (
          !touch ||
          (stage.goal.effector.type !== "hand" && !seated) ||
          stage.goal.freedom?.type !== "fixed"
        )
          return refuseHumanMotion({
            kind: "parameter",
            axis: `stages[${i}].fixedWrist`,
            value: true,
            reason: "an assigned wrist pose requires a fixed hand touch or frozen held placement",
            fix: "give the hand touch fixed freedom or freeze the held bearing",
          });
        (fixedWristKeys ??= new Set()).add(reachTime);
        if (seated) fixedWristKeys.add(leaveTime);
      }
      if (touch) {
        (contactKeys ??= new Set()).add(reachTime);
        if (stage.goal.effector.type === "hand" || seated)
          contactKeys.add(leaveTime);
      }
      if (touch)
        uses.push(
          defaultsValue(context, { key: "contact.touch" }).use,
        );
      // A path that leaves this goal at once opens on its nominal place, so a
      // scattered endpoint would jump onto it.
      const scattered: ReturnType<typeof humanReachVariationScatter> | undefined = touch || joined
        ? undefined
        : humanReachVariationScatter(context, {
            goal: stage.goal,
            rotation,
            from: before,
            to: arrival,
            channel: `${side}/${i}`,
          });
      if (scattered?.warnings !== undefined)
        warnings.push(...scattered.warnings);
      if (scattered?.success === false) return scattered;
      if (scattered !== undefined)
        variations.push(...scattered.value.variations);
      const shift: IAutoMovieVector3 = scattered?.value.offset ?? { x: 0, y: 0, z: 0 };
      const aimed: ReturnType<typeof prepareHumanReachVariationAimed> =
        prepareHumanReachVariationAimed(context, {
          goal: stage.goal,
          rotation,
          from: before,
          to: arrival,
          start: held === undefined ? start : held.end,
          end: reachTime,
        });
      if (aimed.warnings !== undefined) warnings.push(...aimed.warnings);
      if (!aimed.success) return aimed;
      uses.push(...aimed.value.uses);
      variations.push(...aimed.value.variations);
      const progress: (ratio: number) => number = aimed.value.progress;
      function adjust(
        placed: IAutoMovieHumanLimbGoal,
        t: number,
      ): IAutoMovieHumanLimbGoal {
        if (touch) return t === reachTime || (seated && t === leaveTime)
          ? { ...placed, touch: true }
          : placed;
        return {
          ...placed,
          point: AutoMovieCoreVector3.add(placed.point, shift),
          bend: AutoMovieCoreVector3.add(placed.bend, shift),
        };
      }
      function adjusted(
        source: HumanReachTrajectoryRead,
      ): HumanReachTrajectoryRead {
        function read(
          now: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieHumanLimbGoal {
          return adjust(source(now, t), t);
        }
        function observe(
          now: IAutoMovieMotionHumanPosture,
          t: number,
        ): IGoalRead {
          const result: IGoalRead = observeHumanReach(source, now, t);
          return result.success ? { ...result, value: adjust(result.value, t) } : result;
        }
        return Object.assign(read, { observe });
      }
      const read: HumanReachTrajectoryRead = adjusted(nominal);
      if (target !== undefined) {
        const material: NonNullable<typeof target> = { ...target, read: adjusted(target.read) };
        read.material = (): typeof material => material;
      }
      const hold: IHumanReachTrajectoryHold = {
        start: reachTime,
        end: leaveTime,
        read,
        progress,
      };
      const clearTime: number =
        leaveTime + Math.min(straight(retreat), (next - leaveTime) / 2);
      const retreats: boolean = retreat > 0 && leaveTime < next;
      const withdraw: ReturnType<typeof prepareGoal> | undefined = retreats
        ? prepareGoal({ ...goal, goal: stage[HUMAN_REACH_WITHDRAWAL] ?? clearGoal, back: retreat })
        : undefined;
      if (withdraw !== undefined && !withdraw.success) return withdraw;
      return {
        ...left,
        previous: retreats ? clearTime : leaveTime,
        effector: stage.goal.effector,
        holds: [
          ...approached,
          hold,
          ...(withdraw !== undefined
            ? [
                {
                  start: clearTime,
                  end: clearTime,
                  read: withdraw.value,
                  ...(normal === undefined ? {} : { withdrawing: normal }),
                },
              ]
            : []),
        ],
      };
    },
    {
      previous: start,
      effector: undefined,
      holds: [],
      events: [],
      contacts: [],
      traces: [],
      rests: [],
    },
  );
  const metadata = warnings.length === 0 ? {} : { warnings };
  if ("success" in staged) return { ...staged, ...metadata };
  const { holds, events, contacts, traces, rests }: IStageLeft = staged;
  const first: IHumanReachTrajectoryHold = holds[0]!;
  const value: ITrajectory = {
    read: prepareHumanReachTrajectory(holds),
    start,
    ready: first.start,
    // Each stage is reached and left at rest, so its ends are stops.
    keys: [
      ...new Set([
        ...holds.flatMap((
          { start, end }: IHumanReachTrajectoryHold,
        ): number[] => [
          start,
          end,
        ]),
        ...rests,
      ]),
    ]
      .sort((a: number, b: number): number => a - b)
      .map((time: number): ITrajectoryKey => ({ time, type: "stop" })),
    // A live goal held for a while is wherever its target goes meanwhile.
    followsPath: rests.length !== 0 ||
      props.stages.some((
        stage: IAutoMovieMotionHumanReach.IStage<string>,
        i: number,
      ): boolean =>
        stage.type === "goal" && stage.goal.track === "live" &&
        (stage.end === undefined
          ? i === props.stages.length - 1 && back === undefined &&
            phases.time(stage.start) < phases.end
          : phases.time(stage.start) < phases.time(stage.end))
      ),
    ...(contactKeys === undefined ? {} : { contactKeys }),
    ...(fixedWristKeys === undefined ? {} : {
      fixedWristKeys,
      placedAt: preparePlacedReachArm(context, side),
    }),
    relax: back === undefined ? phases.end : holds[holds.length - 1]!.end,
    ...(back === undefined ? {} : { end: back }),
    ...(first.progress === undefined ? {} : { rise: first.progress }),
    events,
    contacts,
    traces,
  };
  return { success: true, value, ...metadata };
}
