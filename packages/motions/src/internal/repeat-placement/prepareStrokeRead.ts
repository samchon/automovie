import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import { prepareHumanReachTrajectoryBlend } from "../reach-placement/prepareHumanReachTrajectoryBlend";
import { readHumanTraceSurfaceStops } from "../trace-timing/readHumanTraceSurfaceStops";
import type { BeneathFrame } from "./BeneathFrame";
import type { IHumanStrokeArm } from "./IHumanStrokeArm";
import type { IHumanStrokeAt } from "./IHumanStrokeAt";
import type { IHumanStrokeClock } from "./IHumanStrokeClock";
import type { IHumanStrokeTraceTimed } from "./IHumanStrokeTraceTimed";
import type { IStrokeRead } from "./IStrokeRead";
import { entry } from "./entry";
import { handed } from "./handed";
import { humanStrokeMeetingFrame } from "./humanStrokeMeetingFrame";
import { humanStrokeNeeded } from "./humanStrokeNeeded";
import { humanStrokeSideOf } from "./humanStrokeSideOf";
import { humanStrokeTraceLoop } from "./humanStrokeTraceLoop";
import { line } from "./line";
import { local } from "./local";
import { moved } from "./moved";
import { prepareAim } from "./prepareAim";
import { prepareBeneathFrame } from "./prepareBeneathFrame";
import { prepareCarried } from "./prepareCarried";
import { prepareCentred } from "./prepareCentred";
import { prepareElbow } from "./prepareElbow";
import { prepareHumanStrokeAt } from "./prepareHumanStrokeAt";
import { prepareHumanStrokeSwing } from "./prepareHumanStrokeSwing";
import { prepareHumanStrokeTraceTimed } from "./prepareHumanStrokeTraceTimed";
import { turned } from "./turned";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Prepare the limb goal an arm stroke holds at a second.
 */
export function prepareStrokeRead(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanStrokeArm,
  clock: IHumanStrokeClock,
): IAutoMovieResult<IStrokeRead, IAutoMovieMotionError, null> {
  const stroke: IAutoMovieMotionHumanRepeat.IStroke = props.stroke;
  const cycle: (t: number) => IHumanStrokeAt = prepareHumanStrokeAt(clock);
  const blend: ReturnType<typeof prepareHumanReachTrajectoryBlend> =
    prepareHumanReachTrajectoryBlend();
  const warnings: IAutoMovieMotionError[] = [];
  function goal(spec: IAutoMovieMotionHumanEffectorGoal): ReturnType<IHumanStrokeArm["reader"]> {
    const prepared: ReturnType<IHumanStrokeArm["reader"]> = props.reader(spec);
    warnings.push(...(prepared.warnings ?? []));
    return prepared.success || warnings.length === 0 ? prepared : { ...prepared, warnings };
  }
  function still(read: HumanReachTrajectoryRead): IAutoMovieResult.ISuccess<IStrokeRead, IAutoMovieMotionError> {
    return { success: true, value: { read, uses: [] }, ...(warnings.length === 0 ? {} : { warnings }) };
  }
  function strokePoint(turns: boolean): ReturnType<typeof humanStrokeNeeded> {
    const needed: ReturnType<typeof humanStrokeNeeded> = humanStrokeNeeded(props, stroke, context, props.start);
    if (!needed.success || !turns) return needed;
    return handed(needed.value, stroke, context, props.start);
  }
  function bindFrame(target: IAutoMovieMotionFrameTarget): IAutoMovieResult<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>, IAutoMovieMotionError, null> {
    return readHumanValidation(context, (): ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt> =>
      AutoMovieMotionHumanFrame.prepareAt(context, { target }), props.start);
  }
  switch (stroke.type) {
    case "between": {
      const from: ReturnType<typeof goal> = goal(stroke.from);
      if (!from.success) return from;
      const to: ReturnType<typeof goal> = goal(stroke.to);
      if (!to.success) return to;
      return still((posture, t) =>
        blend(from.value(posture, t), to.value(posture, t), cycle(t).swing),
      );
    }
    case "slide": {
      const effector: ReturnType<typeof strokePoint> = strokePoint(false);
      if (!effector.success) return effector;
      const along: ReturnType<typeof line> =
        stroke.along === "line"
          ? line(context, effector.value, stroke.goal, props.start)
          : { success: true, value: AutoMovieEngineVector3.normalize(stroke.along) };
      if (!along.success) return along;
      const from: ReturnType<typeof goal> = goal({
        effector: effector.value,
        target: stroke.goal,
      });
      if (!from.success) return from;
      const to: ReturnType<typeof goal> = goal({
        effector: effector.value,
        target: {
          type: "offset",
          of: stroke.goal,
          transform: {
            position: AutoMovieEngineVector3.scale(along.value, stroke.travel),
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
      });
      if (!to.success) return to;
      return still((posture, t) =>
        blend(from.value(posture, t), to.value(posture, t), cycle(t).swing),
      );
    }
    case "pivot": {
      const effector: ReturnType<typeof strokePoint> = strokePoint(true);
      if (!effector.success) return effector;
      const side: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(context, effector.value, props.start);
      if (!side.success) return side;
      const landing: ReturnType<typeof goal> = goal({
        effector: effector.value,
        target: stroke.goal,
      });
      if (!landing.success) return landing;
      const elbow: ReturnType<typeof prepareElbow> | undefined =
        stroke.about === "wrist" ? undefined : prepareElbow(context, side.value);
      const face: ReturnType<typeof bindFrame> = bindFrame(stroke.goal);
      if (!face.success) return { ...face, ...(warnings.length === 0 ? {} : { warnings }) };
      const faceAt: (t: number) => IAutoMovieRigidTransform = face.value;
      return still((posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = landing.value(posture, t);
        const angle: number = stroke.angle * cycle(t).swing;
        if (angle === 0) return goal;
        const pivot: IAutoMovieVector3 =
          elbow === undefined ? goal.point : elbow(posture, goal);
        const face: IAutoMovieRigidTransform = faceAt(t);
        const normal: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(face.rotation, {
            x: 0,
            y: 1,
            z: 0,
          });
        // Turning about r × n lifts the face off the goal along its normal.
        const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(face.position, pivot),
            normal,
          ),
        );
        return turned(
          goal,
          pivot,
          AutoMovieEngineQuaternion.prepareAxisAngle(axis)(angle),
        );
      });
    }
    case "twist": {
      const effector: ReturnType<typeof strokePoint> = strokePoint(true);
      if (!effector.success) return effector;
      const side: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(context, effector.value, props.start);
      if (!side.success) return side;
      const base: HumanReachTrajectoryRead =
        props.base ?? entry(context, side.value);
      const point: ReturnType<typeof local> = local(context, effector.value, props.start, side.value);
      if (!point.success) return point;
      const carried: (goal: IAutoMovieHumanLimbGoal) => IAutoMovieRigidTransform =
        prepareCarried(point.value);
      return still((posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = base(posture, t);
        const angle: number = stroke.angle * cycle(t).swing;
        if (angle === 0) return goal;
        const placed: IAutoMovieRigidTransform = carried(goal);
        return turned(
          goal,
          placed.position,
          AutoMovieEngineQuaternion.prepareAxisAngle(
            AutoMovieEngineQuaternion.rotateVector(placed.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }),
          )(angle),
        );
      });
    }
    case "aim": {
      const effector: ReturnType<typeof strokePoint> = strokePoint(true);
      if (!effector.success) return effector;
      const side: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(context, effector.value, props.start);
      if (!side.success) return side;
      const base: HumanReachTrajectoryRead =
        props.base ?? entry(context, side.value);
      const point: ReturnType<typeof local> = local(context, effector.value, props.start, side.value);
      if (!point.success) return point;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        stroke.axis,
      );
      const aim: ReturnType<typeof prepareAim> = prepareAim(point.value, axis);
      if (stroke.mode === "centered") {
        if (stroke.span <= 0 || stroke.span >= 180)
          return refuseHumanMotion({
            performer: context.subject,
            kind: "parameter",
            axis: "stroke.span",
            value: stroke.span,
            reason: "a centered sweep spans less than a half turn",
            fix: "give a span between 0 and 180 degrees",
          }, context.offset + props.start);
        const fixed: IAutoMovieHumanLimbGoal | undefined =
          props.base === undefined && stroke.target.type === "world"
            ? aim(
                base(context.entry.posture, props.start),
                stroke.target.transform.position,
              )
            : undefined;
        const centred: HumanReachTrajectoryRead =
          fixed === undefined
            ? prepareCentred(context, stroke.target, base, aim)
            : () => fixed;
        const up: (degrees: number) => IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
        const half: number = stroke.span / 2;
        const swing: (ratio: number) => number = prepareHumanStrokeSwing();
        return still((posture, t) => {
          const center: IAutoMovieHumanLimbGoal = centred(posture, t);
          const { ratio, amplitude }: IHumanStrokeAt = cycle(t);
          // Fixed periods join a sine's velocities at the centre. Varied
          // periods settle there so the adjacent cycles join without a jump.
          const yaw: number = stroke.vary
            ? ratio < 0.5
              ? swing(2 * ratio)
              : -swing(2 * ratio - 1)
            : Math.sin(2 * Math.PI * ratio);
          return turned(center, center.point, up(half * amplitude * yaw));
        });
      }
      const [fromTarget, toTarget] = stroke.between;
      const from: ReturnType<typeof bindFrame> = bindFrame(fromTarget);
      if (!from.success) return from;
      const to: ReturnType<typeof bindFrame> = bindFrame(toTarget);
      if (!to.success) return to;
      const fromAt: (t: number) => IAutoMovieRigidTransform = from.value;
      const toAt: (t: number) => IAutoMovieRigidTransform = to.value;
      return still((posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = base(posture, t);
        return blend(
          aim(goal, fromAt(t).position),
          aim(goal, toAt(t).position),
          cycle(t).swing,
        );
      });
    }
    case "trace": {
      // Each cycle runs the closed path once, from its first point back to
      // it, on the trace owner's minimum-jerk path and time-optimal timing
      // stretched over the cycle, scaled about the first point by the
      // cycle's amplitude.
      const layout: ReturnType<typeof humanStrokeTraceLoop> = humanStrokeTraceLoop(context, stroke);
      if (!layout.success) return layout;
      const closed: IAutoMovieVector3[] = layout.value;
      const first: IAutoMovieVector3 = closed[0]!;
      const { timed, uses }: IHumanStrokeTraceTimed =
        prepareHumanStrokeTraceTimed(context)(closed);
      const nominal: number = (props.end - props.start) / props.count;
      if (nominal < timed.end)
        return refuseHumanMotion({
          performer: context.subject,
          kind: "parameter",
          axis: "until",
          value: props.end,
          feasible: {
            kind: "range",
            minimum: props.start + props.count * timed.end,
            maximum: null,
            unit: "s",
          },
          reason: `each cycle traces the path in ${nominal.toFixed(3)} s, and the hand's rate limits need ${timed.end.toFixed(3)} s`,
          fix: "lengthen the window, make fewer cycles, or shorten the path",
        }, context.offset + props.start);
      const effector: ReturnType<typeof handed> = handed(stroke.effector, stroke, context, props.start);
      if (!effector.success) return effector;
      const start: ReturnType<typeof goal> = goal({
        effector: effector.value,
        target: {
          type: "offset",
          of: stroke.frame,
          transform: {
            position: first,
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
      });
      if (!start.success) return start;
      const frame: BeneathFrame = prepareBeneathFrame(context, stroke.frame);
      const read: HumanReachTrajectoryRead = (posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = start.value(posture, t);
        const at: IHumanStrokeAt = cycle(t);
        if (at.ratio <= 0 || at.ratio >= 1) return goal;
        const local: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(
            timed.at(at.ratio * timed.end),
            first,
          ),
          at.amplitude,
        );
        const delta: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          frame(posture, t).rotation,
          local,
        );
        return moved(goal, delta);
      };
      const rests: number[] = readHumanTraceSurfaceStops(timed.surfaces, 0, timed.end)
        .slice(1, -1)
        .map((time: number): number => time / timed.end);
      return { success: true, value: { read, uses, rests }, ...(warnings.length === 0 ? {} : { warnings }) };
    }
    case "meeting": {
      // The joined contact pumps along world up on the clock every role
      // shares (`shared`), so the partners' hands stay together.
      const effector: ReturnType<typeof strokePoint> = strokePoint(true);
      if (!effector.success) return effector;
      const frame: ReturnType<typeof humanStrokeMeetingFrame> = humanStrokeMeetingFrame(context, stroke, props.start);
      if (!frame.success) return frame;
      const contact: ReturnType<typeof goal> = goal({
        effector: effector.value,
        target: {
          type: "world",
          transform: frame.value,
        },
      });
      if (!contact.success) return contact;
      return still((posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = contact.value(posture, t);
        // Centred on the joined contact: the amplitude is the peak rise and
        // fall about it (`IOpenPalmPump`), and the shared clock's equal
        // periods join a sine's velocities at every turn.
        const { ratio, amplitude }: IHumanStrokeAt = cycle(t);
        return moved(goal, {
          x: 0,
          y: stroke.amplitude * amplitude * Math.sin(2 * Math.PI * ratio),
          z: 0,
        });
      });
    }
    case "joint":
      return refuseHumanMotion({
        performer: context.subject,
        kind: "parameter",
        axis: "stroke",
        value: stroke.type,
        reason:
          "a joint stroke swings clinical angles, which no limb goal states",
        fix: "repeat it with AutoMovieMotionHumanRepeat.of, not as a reach stage",
      }, context.offset + props.start);
  }
}
