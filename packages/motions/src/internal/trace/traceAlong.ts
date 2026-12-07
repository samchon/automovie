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
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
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

/**
 * Move a hand surface or a point of a held prop along a path over a window.
 */
export function traceAlong<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrace.IAlong<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  if (props.effector.type === "held") {
    if (props.contact !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "contact",
        value: props.contact,
        reason: "a bearing contact window can name a hand surface only",
        fix: "place the tool's material point with the course and its frame",
      });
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
  const hand: IAutoMovieMotionHumanEffectorHand = handOf(props.effector);
  const side: AutoMovieHumanSide = hand.side;
  const surface: IAutoMovieMotionHumanHand.Surface = hand.surface ?? "palm";
  const begins: number = props.phases.time(props.start);
  const ends: number = props.phases.time(props.end);
  const traced: IHumanTraceTimed = prepareHumanTraceTimed(context, {
    path: props.path,
    frame: props.frame,
    start: begins,
    end: ends,
    axis: "end",
    label: String(props.end),
    ...(props.ratios === undefined ? {} : { ratios: props.ratios }),
  });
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
  const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    props.frame,
  )(beneath).at;
  const opening: IAutoMovieRigidTransform = frame(begins);
  const opened: IAutoMoviePose = poseAt(begins);
  const held: IHeld = holdAt(
    context,
    opened,
    opening,
    side,
    surface,
    humanTraceExtremes(traced),
    traced.points.length,
  );
  const spans: readonly IHumanTracePathSpan[] = prepareHumanTraceSurfaceSpans(traced)(
    begins,
    ends,
  );
  const input: string = side === "left" ? "trace.left" : "trace.right";
  return prepareHumanPart({
    tracks: [
      prepareHumanHandTraceTrack(context, {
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
      }),
    ],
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
  });
}
