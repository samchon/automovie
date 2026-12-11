import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrace,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IHumanFrameReader } from "../reference-frames/IHumanFrameReader";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type { IHumanTraceSize } from "../trace-placement/IHumanTraceSize";
import { humanTraceExtremes } from "../trace-placement/humanTraceExtremes";
import { prepareHumanHandTraceTrack } from "../trace-placement/prepareHumanHandTraceTrack";
import { prepareHumanToolTrace } from "../trace-placement/prepareHumanToolTrace";
import { prepareHumanTraceContacts } from "../trace-placement/prepareHumanTraceContacts";
import type { IHumanTracePathSpan } from "../trace-timing/IHumanTracePathSpan";
import type { IHumanTraceTimed } from "../trace-timing/IHumanTraceTimed";
import { prepareHumanTraceSurfaceSpans } from "../trace-timing/prepareHumanTraceSurfaceSpans";
import { prepareHumanTraceTimed } from "../trace-timing/prepareHumanTraceTimed";
import { readHumanTraceSurfaceStops } from "../trace-timing/readHumanTraceSurfaceStops";
import type { IHeld } from "./IHeld";
import { handOf } from "./handOf";
import { holdAt } from "./holdAt";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Move a hand surface or a point of a held prop along a path over a window.
 */
export function traceAlong<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrace.IAlong<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  if (props.effector.type === "held") {
    if (props.contact !== undefined)
      return refuseHumanMotion({
        performer: context.subject,
        kind: "parameter",
        axis: "contact",
        value: props.contact,
        reason: "a bearing contact window can name a hand surface only",
        fix: "place the tool's material point with the course and its frame",
      }, context.offset);
    return prepareHumanToolTrace(context, {
      effector: props.effector,
      path: props.path,
      frame: props.frame,
      start: props.phases.time(props.start),
      clock: {
        type: "window",
        end: props.phases.time(props.end),
        ...(props.ratios === undefined ? {} : { ratios: props.ratios }),
      },
      ...(props.elbow === undefined ? {} : { elbow: props.elbow }),
      command: "AutoMovieMotionHumanTrace.along",
    });
  }
  const effector: ReturnType<typeof handOf> = handOf(context, props.effector);
  if (!effector.success) return effector;
  const hand: IAutoMovieMotionHumanEffectorHand = effector.value;
  const side: AutoMovieHumanSide = hand.side;
  const surface: IAutoMovieMotionHumanHand.Surface = hand.surface ?? "palm";
  const begins: number = props.phases.time(props.start);
  const ends: number = props.phases.time(props.end);
  const timing: ReturnType<typeof prepareHumanTraceTimed> = prepareHumanTraceTimed(context, {
    path: props.path,
    frame: props.frame,
    start: begins,
    end: ends,
    axis: "end",
    label: String(props.end),
    ...(props.ratios === undefined ? {} : { ratios: props.ratios }),
  });
  if (!timing.success) return timing;
  const traced: IHumanTraceTimed = timing.value;
  const size: IHumanTraceSize = traced.size;
  const readBeneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const postures: Map<number, IAutoMovieMotionHumanPosture> = new Map();
  function beneath(time: number): IAutoMovieMotionHumanPosture {
    const known: IAutoMovieMotionHumanPosture | undefined = postures.get(time);
    if (known !== undefined) return known;
    const posture: IAutoMovieMotionHumanPosture = readBeneath(time);
    postures.set(time, posture);
    return posture;
  }
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> | undefined =
    context.beneath?.length
      ? prepareAssembleHumanPosture(context.body)
      : undefined;
  function poseAt(time: number): IAutoMoviePose {
    return assemble?.(beneath(time)).pose ?? context.entry.pose;
  }
  const bound: IAutoMovieResult<IHumanFrameReader, IAutoMovieMotionError, null> = readHumanValidation(
    context,
    (): IHumanFrameReader => prepareHumanFrame(context, props.frame)(beneath),
    begins,
  );
  if (!bound.success) return bound;
  const frame: (t: number) => IAutoMovieRigidTransform = bound.value.at;
  const placed: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> = readHumanValidation(context, (): IAutoMovieRigidTransform => frame(begins), begins);
  if (!placed.success) return placed;
  const opening: IAutoMovieRigidTransform = placed.value;
  const opened: IAutoMoviePose = poseAt(begins);
  const holding: ReturnType<typeof holdAt> = holdAt(
    context,
    opened,
    opening,
    side,
    surface,
    humanTraceExtremes(traced),
    traced.points.length,
    begins,
  );
  if (!holding.success) return holding;
  const held: IHeld = holding.value;
  const spans: readonly IHumanTracePathSpan[] = prepareHumanTraceSurfaceSpans(traced)(
    begins,
    ends,
  );
  const input: string = side === "left" ? "trace.left" : "trace.right";
  const track: ReturnType<typeof prepareHumanHandTraceTrack> = prepareHumanHandTraceTrack(context, {
        side,
        surface,
        ...(props.elbow === undefined ? {} : { elbow: props.elbow }),
        held,
        input,
        stops: traced.beats?.stops ?? readHumanTraceSurfaceStops(spans, begins, ends),
        ...(traced.beats === undefined ? {} : { beats: traced.beats.times }),
        touch: traced.uses.find((use) => use.key === "contact.touch")!
          .value as number,
        point: traced.local,
        beneath,
        pose: (time: number): IAutoMoviePose =>
          time === begins ? opened : poseAt(time),
        frame: (time: number): IAutoMovieRigidTransform =>
          time === begins ? opening : frame(time),
  });
  if (!track.success) return track;
  return { ...track, value: prepareHumanPart({
    tracks: [track.value],
    inputs: [{ name: input, target: props.frame }],
    contacts:
      props.contact === undefined
        ? []
        : prepareHumanTraceContacts(
            props.frame,
            side === "left" ? "leftHand" : "rightHand",
          )(spans, props.phases.end),
    defaults: traced.uses,
    variations: size.use === undefined ? [] : [size.use],
  }) };
}
