import { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { requireHumanKeyCurve } from "./requireHumanKeyCurve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IHumanFallPath as IPrepareHumanFallHumanFallPath } from "../human-reaction/fall/prepare-human-fall/IHumanFallPath";
import type { IShape } from "./prepare-human-fall-part/IShape";
import { matchInstant } from "./prepare-human-fall-part/matchInstant";
import { sameInstant } from "./prepare-human-fall-part/sameInstant";
import { preparePosition } from "./prepare-human-fall-part/preparePosition";

/** Place the fall and its airborne shape keys on the action clock. */
export function prepareHumanFallPart<Instant extends string>(
  stature: number,
  props: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
  clock: IAutoMovieMotionInterval,
  entry: IAutoMovieMotionHumanPosture,
  path: IPrepareHumanFallHumanFallPath,
): IAutoMovieMotionHumanPreparedPart {
  const { phases }: IAutoMovieMotionHumanFlight.IFallWindow<Instant> = props;
  const { start, end }: IAutoMovieMotionInterval = clock;
  const inflated: number | undefined = path.inflated === undefined
    ? undefined
    : start + path.inflated;
  const open: number | undefined = props.open === undefined
    ? undefined
    : phases.time(props.open);
  if (inflated !== undefined || open !== undefined)
    matchInstant(
      "open",
      open,
      inflated === undefined ? undefined : start + path.measure.open,
    );
  matchInstant("end", end, start + path.measure.land);

  let previous: number = -Infinity;
  const shapes: IShape[] = (props.keys ?? []).map((key, index: number): IShape => {
    const time: number = phases.time(key.time);
    if (time < start || time > end || time <= previous)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${index}].time`,
        value: time,
        reason: "posture keys must increase strictly inside the fall window, including its endpoints",
        fix: "place the keys in order from exit to touchdown",
      });
    previous = time;
    const { lift, yaw, pitch, roll, joints } = key.posture;
    return {
      time,
      type: key.stop === true ? "stop" : "pass",
      lift: lift * stature,
      heading: humanPostureHeading({ yaw: entry.yaw + yaw, pitch, roll }),
      joints: { ...entry.joints, ...joints },
    };
  });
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
  const position: IAutoMovieMotionHumanPreparedCurve = preparePosition(
    path,
    start,
    end,
    times,
    lift,
  );
  const bones: Set<AutoMovieHumanoidBone> = new Set();
  for (const { joints } of shapes)
    for (const bone of Object.keys(joints) as AutoMovieHumanoidBone[]) bones.add(bone);
  return prepareHumanPart({
    tracks: [
      {
        type: "root",
        start,
        end,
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
          end,
          blend: "replace",
          angles: shapes.map(({ time, type, joints }: IShape): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const [x, y, z] = joints[bone] ?? [0, 0, 0];
            return { time, type, value: { x, y, z } };
          }),
        }),
      ),
    ],
    events: [
      ...(open === undefined || inflated === undefined ? [] : [
        { name: "opened", time: open },
        { name: "inflated", time: inflated },
      ]),
      { name: "touchdown", time: end },
    ],
    ends: { kind: "airborne" },
    flights: 1,
  });
}
