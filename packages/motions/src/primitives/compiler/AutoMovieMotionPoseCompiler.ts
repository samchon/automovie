import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compileHumanPoseQuery } from "../../internal/motion-compiler/compileHumanPoseQuery";

/** Compile a standalone posture measurement before binding its performer or observations. */
export namespace AutoMovieMotionPoseCompiler {
  /** Live inputs and readers for each fixed query. Keep borrowed rig data immutable. */
  export interface IBindings {
    placement: (body: IAutoMovieMotionHumanBody) => (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanColliders.IPlaced[];
    distance: (body: IAutoMovieMotionHumanBody) => (bones: IAutoMovieResolvedBones) => (a: IAutoMovieVector3, b: IAutoMovieVector3) => IAutoMovieMotionHumanColliders.IDistance;
    display: (body: IAutoMovieMotionHumanBody, base?: IAutoMoviePose) => (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose;
    resolve: (context: IAutoMovieMotionHumanActionContext, base?: IAutoMoviePose) => (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose;
    hips: (context: IAutoMovieMotionHumanActionContext) => (posture: IAutoMovieMotionHumanPosture) => Record<AutoMovieHumanSide, IAutoMovieVector3>;
    lower: (context: IAutoMovieMotionHumanActionContext) => (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture;
    carry: (posture: IAutoMovieMotionHumanPosture) => (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture;
    trajectory: (sample: IAutoMovieMotionHumanPose.ITrajectory["sample"]) => (t: number) => number[];
    rest: (context: IAutoMovieMotionHumanActionContext) => IAutoMovieResult<(posture: IAutoMovieMotionHumanPosture) => number, IAutoMovieMotionError, null>;
  }

  /** Bind fixed choices once. Reuse the result with independent bodies or samples. */
  export function compile<Q extends IAutoMovieMotionHumanPose.IQuery>(
    query: Q,
  ): IBindings[Q["type"]];
  export function compile(query: IAutoMovieMotionHumanPose.IQuery): IBindings[keyof IBindings] {
    return compileHumanPoseQuery(query);
  }
}
