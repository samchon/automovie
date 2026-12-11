import { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanFallPath as IPrepareHumanFallHumanFallPath } from "../human-reaction/fall/prepare-human-fall/IHumanFallPath";
import type { IShape } from "./prepare-human-fall-part/IShape";
import { matchInstant } from "./prepare-human-fall-part/matchInstant";
import { preparePosition } from "./prepare-human-fall-part/preparePosition";
import { sameInstant } from "./prepare-human-fall-part/sameInstant";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { requireHumanKeyCurve } from "./requireHumanKeyCurve";

/** Place the fall and its airborne shape keys on the action clock. */
export function prepareHumanFallPart<Instant extends string>(
  stature: number,
  props: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
  clock: IAutoMovieMotionInterval,
  entry: IAutoMovieMotionHumanPosture,
  path: IPrepareHumanFallHumanFallPath,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const { phases }: IAutoMovieMotionHumanFlight.IFallWindow<Instant> = props;
  const { start, end }: IAutoMovieMotionInterval = clock;
  const inflated: number | undefined = path.inflated === undefined
    ? undefined
    : start + path.inflated;
  const opening = readHumanValidation(undefined, () =>
    props.open === undefined ? undefined : phases.time(props.open));
  if (!opening.success) return opening;
  const open: number | undefined = opening.value;
  const canopyOpened: number | undefined = path.landed !== false ? open
    : path.opened === undefined ? (inflated === undefined ? undefined : start + path.measure.open)
      : start + path.opened;
  if (path.landed !== false && (inflated !== undefined || open !== undefined)) {
    const matched = matchInstant(
      "open",
      open,
      inflated === undefined ? undefined : start + path.measure.open,
    );
    if (!matched.success) return matched;
  }
  const touchdown = matchInstant("end", end, start + path.measure.land);
  if (!touchdown.success) return touchdown;

  let previous: number = -Infinity;
  const shapes: IShape[] = [];
  for (const [index, key] of (props.keys ?? []).entries()) {
    const reading = readHumanValidation(undefined, () => phases.time(key.time));
    if (!reading.success) return reading;
    const time: number = reading.value;
    if (path.landed === false && time > end) continue;
    if (time < start || time > end || time <= previous)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `keys[${index}].time`,
        value: time,
        reason: "posture keys must increase strictly inside the fall window, including its endpoints",
        fix: "place the keys in order from exit to touchdown",
      });
    previous = time;
    const { lift, yaw, pitch, roll, joints } = key.posture;
    shapes.push({
      time,
      type: key.stop === true ? "stop" : "pass",
      lift: lift * stature,
      heading: humanPostureHeading({ yaw: entry.yaw + yaw, pitch, roll }),
      joints: { ...entry.joints, ...joints },
    });
  }
  if (shapes[0]?.time !== start)
    shapes.unshift({ time: start, type: "stop", lift: 0, heading: humanPostureHeading(entry), joints: entry.joints });

  const lift: AutoMovieEngineMotionKeyCurve.IPrepared | undefined =
    shapes.some((shape: IShape): boolean => shape.lift !== 0)
      ? requireHumanKeyCurve(
          AutoMovieEngineMotionKeyCurve.prepare(
            shapes.map(
              ({ time, type, lift }: IShape): AutoMovieEngineMotionKeyCurve.IKey => ({
                time,
                type,
                value: lift,
              }),
            ),
          ),
        )
      : undefined;
  const times: number[] = [...new Set([
    ...shapes.map(({ time }: IShape): number => time),
    ...(open === undefined ? [] : [open]),
    end,
  ])];
  if (inflated !== undefined && !times.some((time: number): boolean => sameInstant(time, inflated)))
    times.push(inflated);
  times.sort((a: number, b: number): number => a - b);
  const placed = preparePosition(
    path,
    start,
    end,
    times,
    lift,
  );
  if (!placed.success && placed.value === null) return { ...placed, value: null };
  const position = placed.value!;
  const until = placed.success ? end : position.times.at(-1)!;
  const bones: Set<AutoMovieHumanoidBone> = new Set();
  for (const { joints } of shapes)
    for (const bone of Object.keys(joints) as AutoMovieHumanoidBone[]) bones.add(bone);
  const value = prepareHumanPart({
    tracks: [
      {
        type: "root",
        start,
        end: until,
        position,
        rotation: prepareHumanCurve({
          type: "rotation",
          keys: shapes.map(({ time, type, heading }: IShape): AutoMovieEngineMotionKeyCurve.IRotationKey => ({ time, type, value: heading })),
        }),
      },
      ...[...bones].map((bone: AutoMovieHumanoidBone) =>
        prepareHumanJointTrack({
          bone,
          start,
          end: until,
          blend: "replace",
          angles: shapes.map(({ time, type, joints }: IShape): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const [x, y, z] = joints[bone] ?? [0, 0, 0];
            return { time, type, value: { x, y, z } };
          }),
        }),
      ),
    ],
    events: [
      ...(canopyOpened === undefined ? [] : [{ name: "opened", time: canopyOpened }]),
      ...(inflated === undefined ? [] : [{ name: "inflated", time: inflated }]),
      ...(path.landed === false ? [] : [{ name: "touchdown", time: end }]),
    ].filter(({ time }) => time <= until),
    ...(placed.success && path.landed !== false ? { ends: { kind: "airborne" } } : {}),
    flights: 1,
  });
  return { ...placed, value };
}
