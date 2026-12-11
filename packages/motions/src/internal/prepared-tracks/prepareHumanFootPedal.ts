import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanFootPedalTiming } from "../instrument-performance/prepareHumanFootPedalTiming";
import { prepareHumanFootPedalTransfer } from "../instrument-performance/prepareHumanFootPedalTransfer";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IPlacement } from "./prepare-human-foot-pedal/IPlacement";
import type { IPlate } from "./prepare-human-foot-pedal/IPlate";
import type { IPlateFrame } from "./prepare-human-foot-pedal/IPlateFrame";
import type { IRocker } from "./prepare-human-foot-pedal/IRocker";
import type { IStop } from "./prepare-human-foot-pedal/IStop";
import type { ITimePlacement } from "./prepare-human-foot-pedal/ITimePlacement";
import type { ITimeTravel } from "./prepare-human-foot-pedal/ITimeTravel";
import type { ITravelStation } from "./prepare-human-foot-pedal/ITravelStation";
import { midpoint } from "./prepare-human-foot-pedal/midpoint";
import { preparePedalLeg } from "./prepare-human-foot-pedal/preparePedalLeg";
import { preparePlate } from "./prepare-human-foot-pedal/preparePlate";
import { prepareRocker } from "./prepare-human-foot-pedal/prepareRocker";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/** Plan the pedal coordinate and the corresponding foot rocker on one clock. */
export function prepareHumanFootPedal<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IPedal<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { side, staging, phases } = props;
  const end: number = phases.end;
  const timing: ReturnType<typeof prepareHumanFootPedalTiming> =
    prepareHumanFootPedalTiming(props.presses, end, staging);
  const plate: IPlate = preparePlate(context, props.target, props.articulation);
  const pivot: "heel" | "ankle" = props.pivot ?? "heel";
  const resting: IPlateFrame = plate.at(0);
  const toes: number = context.entry.pose.joints.find((joint) => joint.bone === `${side}Toes`)?.flexion ?? 0;
  const transfer: ReturnType<typeof prepareHumanFootPedalTransfer> | undefined = staging === undefined
    ? undefined
    : prepareHumanFootPedalTransfer(
        context,
        side,
        pivot,
        staging,
        { position: resting.point, rotation: resting.rotation },
        plate.halfDepth,
        toes,
      );
  const rocker: IRocker = prepareRocker(
    context,
    side,
    pivot,
    plate,
    resting,
    transfer?.rest ?? context.entry.feet[side],
    toes,
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const times: ITimeTravel[] = [];
  const stops: IStop[] = [];
  const positions = new Map<number, IPlacement>([[0, rocker.rest]]);
  const strokes = new Map<number, readonly ITravelStation[]>();
  function position(travel: number): IPlacement {
    const previous: IPlacement | undefined = positions.get(travel);
    if (previous !== undefined) return previous;
    const solved: IPlacement = rocker.at(plate.at(travel));
    positions.set(travel, solved);
    return solved;
  }
  stop(timing.contactStart, 0);
  for (const press of timing.strokes) {
    const motion: number = plate.travel * press.share;
    const stations: readonly ITravelStation[] = prepareStroke(motion);
    stop(press.start, 0);
    for (const { ratio, travel } of stations)
      times.push({ type: "pass", time: press.start + (press.peak - press.start) * ratio, value: travel });
    stop(press.peak, motion);
    stop(press.release, motion);
    for (let j: number = stations.length - 1; j >= 0; --j) {
      const { ratio, travel }: ITravelStation = stations[j]!;
      times.push({
        type: "pass",
        time: press.end - (press.end - press.release) * ratio,
        value: travel,
      });
    }
    stop(press.end, 0);
  }
  stop(timing.contactEnd, 0);

  const keys: ITimePlacement[] = times.map(({ type, time, value }): ITimePlacement =>
    ({ type, time, placement: position(value) }),
  );
  if (staging !== undefined && transfer !== undefined) {
    keys.unshift(
      { type: "stop", time: staging.start, placement: transfer.entry },
      {
        type: "pass",
        time: midpoint(staging.start, timing.contactStart),
        placement: transfer.apex,
      },
    );
    keys.push(
      {
        type: "pass",
        time: midpoint(timing.contactEnd, staging.end),
        placement: transfer.apex,
      },
      { type: "stop", time: staging.end, placement: transfer.entry },
    );
  }
  const duplicate: number = keys.findIndex(
    ({ time }, index): boolean => index > 0 && time <= keys[index - 1]!.time,
  );
  if (duplicate !== -1)
    throw createHumanMotionAbort({
      kind: "parameter", axis: "presses", value: keys[duplicate]!.time,
      reason: "the pedal's key seconds must strictly increase at the supplied time resolution",
      fix: "separate the ramp and transfer boundaries by more time",
    });
  const track: IAutoMovieMotionHumanPreparedLimb =
    requireHumanValidation(preparePedalLeg(context, side, plate.site, keys));
  const travel = prepareHumanCurve({ type: "scalar", keys: stops });
  const lay: ReturnType<typeof prepareLayPreparedLimb> =
    prepareLayPreparedLimb(context.body, track);
  const foot: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(context.body, `${props.side}Foot`);
  const neutral: IAutoMovieMotionHumanPosture =
    prepareHumanBeneath({ ...context, beneath: [] })(0);
  const travelAt: (t: number) => number = prepareReadPreparedScalar(travel);
  // Check the displayed rocker after the evaluator clamps its joints.
  // Check between neighboring keys as well as at the keys.
  for (const { time, value } of times) admit(time, position(value).plate);
  for (let i: number = 1; i < times.length; ++i) {
    const from: ITimeTravel = times[i - 1]!;
    const to: ITimeTravel = times[i]!;
    if (from.value === to.value) continue;
    const middle: number = midpoint(from.time, to.time);
    admit(middle, plate.at(travelAt(middle)));
  }
  const contacts: IAutoMovieMotionHumanPreparedContact[] = [
    {
      part: `${side}Foot`,
      kind: "bear",
      socket: "ball",
      support: { kind: "prop", subject: plate.prop, point: plate.site },
      start: timing.contactStart / end,
      end: timing.contactEnd / end,
    },
  ];
  if (staging !== undefined && transfer !== undefined) {
    if (pivot === "heel") contacts.push({
      part: `${side}Foot`, kind: "pivot", socket: "heel", support: transfer.support,
      start: timing.contactStart / end, end: timing.contactEnd / end,
    });
    if (staging.start === 0) contacts.push({ ...transfer.plant, start: 0, end: 0 });
    if (staging.end === end) contacts.push({ ...transfer.plant, start: 1, end: 1 });
    for (const [start, finish] of [
      [staging.start, timing.contactStart],
      [timing.contactEnd, staging.end],
    ] as const) {
      const middle: number = midpoint(start, finish);
      transfer.admit(foot(lay(middle, [], neutral)), transfer.apex);
      transfer.admit(foot(lay(midpoint(start, middle), [], neutral)));
      transfer.admit(foot(lay(midpoint(middle, finish), [], neutral)));
    }
    transfer.admit(foot(lay(staging.start, [], neutral)), transfer.entry);
    transfer.admit(foot(lay(staging.end, [], neutral)), transfer.entry);
  }

  return prepareHumanPart({
    tracks: [track],
    events: timing.events,
    contacts,
    drives: [{ prop: plate.prop, articulation: props.articulation, travel }],
  });

  function admit(time: number, frame: IPlateFrame): void {
    const displayed: IAutoMovieRigidTransform = foot(lay(time, [], neutral));
    rocker.admit(displayed.position, displayed.rotation, frame);
  }

  function stop(time: number, value: number): void {
    if (stops.at(-1)?.time === time) return;
    const key: IStop = { type: "stop", time, value };
    stops.push(key);
    times.push(key);
  }

  function prepareStroke(motion: number): readonly ITravelStation[] {
    const previous: readonly ITravelStation[] | undefined = strokes.get(motion);
    if (previous !== undefined) return previous;
    const peak: IPlacement = position(motion);
    // A circular chord's sagitta is r * (1 - cos(angle / 2)).
    // The maximum slope of the minimum-jerk share is 15/8.
    const segments: number = motion === 0
      ? 1
      : Math.max(4, Math.ceil((15 / 8) * Math.abs(peak.pitch) / rocker.step));
    const stations: ITravelStation[] = [];
    for (let i: number = 1; i < segments; ++i) {
      const ratio: number = i / segments;
      stations.push({ ratio, travel: motion * share(ratio) });
    }
    strokes.set(motion, stations);
    return stations;
  }
}
