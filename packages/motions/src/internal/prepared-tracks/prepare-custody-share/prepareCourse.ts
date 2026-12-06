import {
  AutoMovieEngineRigidTransform,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPropTrack } from "../prepareHumanPropTrack";
import { prepareReadPreparedRotation } from "../../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import { isFixedWorldFrameTarget } from "../../reference-frames/isFixedWorldFrameTarget";
import { prepareCustodyFixtureFrame } from "../../prop-custody/prepareCustodyFixtureFrame";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { uprightHumanPropFrame } from "../../partner-exchange/uprightHumanPropFrame";
import type { IShareKey } from "./IShareKey";
import type { IShareHolder } from "./IShareHolder";
import type { IShareCourse } from "./IShareCourse";

/** Compile each pose as a stop and read it against the independent course frame. */
export function prepareCourse<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare<Instant>,
  path: readonly IShareKey[],
  holders: readonly IShareHolder[],
  beneath: (t: number) => IAutoMovieMotionHumanPosture,
): IShareCourse {
  const end: number = Math.max(
    ...holders.map((holder: IShareHolder): number => holder.end),
  );
  const frame: IAutoMovieMotionFrameTarget | undefined = isFixedWorldFrameTarget(
    props.frame,
  )
    ? props.frame
    : prepareCustodyFixtureFrame(context, props.frame, end);
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    frame === undefined
      ? { name: `custody.share:${props.prop}:course`, target: props.frame }
      : undefined;
  // Godot 8bcb7986 (core/math/transform_3d.cpp) composes a local transform
  // by its parent before passing the composed origin and basis on.
  const fixed: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> | undefined =
    frame === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareCompose(
          AutoMovieMotionHumanFrame.prepareAt(context, { target: frame })(0),
        );
  const keys: readonly IShareKey[] = fixed === undefined
    ? path
    : path.map(({ time, pose }: IShareKey): IShareKey => {
        const world: IAutoMovieRigidTransform = fixed(pose);
        return {
          time,
          pose: props.orientation === "upright"
            ? uprightHumanPropFrame(world)
            : world,
        };
      });
  const track: IAutoMovieMotionHumanPreparedProp = prepareHumanPropTrack({
    prop: props.prop,
    start: Math.min(...holders.map(({ start }: IShareHolder): number => start)),
    end,
    ...(input === undefined ? {} : {
      input: input.name,
      ...(props.orientation === "upright" ? { upright: true } : {}),
    }),
    position: keys.map(
      ({ time, pose }: IShareKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        type: "stop",
        time,
        value: pose.position,
      }),
    ),
    rotation: keys.map(
      ({ time, pose }: IShareKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        type: "stop",
        time,
        value: pose.rotation,
      }),
    ),
  });
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(track.position);
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  const parent: ((t: number) => IAutoMovieRigidTransform) | undefined =
    input === undefined
      ? undefined
      : prepareHumanFrame(context, input.target)(beneath).at;
  return {
    track,
    ...(input === undefined ? {} : { input }),
    at(t: number): IAutoMovieRigidTransform {
      const local: IAutoMovieRigidTransform = { position: position(t), rotation: rotation(t) };
      if (parent === undefined) return local;
      const world: IAutoMovieRigidTransform =
        AutoMovieEngineRigidTransform.prepareCompose(parent(t))(local);
      return track.upright === true ? uprightHumanPropFrame(world) : world;
    },
  };
}
