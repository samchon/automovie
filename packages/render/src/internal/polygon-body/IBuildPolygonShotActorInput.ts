import type {
  IAutoMovieHumanSkeleton,
  IAutoMovieProductionFrameRate,
  IAutoMovieRigidTransform,
  IAutoMovieShot,
} from "@automovie/interface";

export interface IBuildPolygonShotActorInput {
  /**
   * Compiled shot and its optional body presentation cues.
   */
  shot: Pick<IAutoMovieShot, "id" | "polygonBodyCues">;
  /**
   * Staged actor id.
   */
  subject: string;
  /**
   * Bind bones and placements used to build the polygon drawing.
   */
  opening: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed">;
  /**
   * Canonical body-frame pose at a shot-local time.
   */
  poseAt: (seconds: number) => Pick<IAutoMovieHumanSkeleton.IOutput, "posed">;
  /**
   * Deterministic, synchronous actor rigid frame at shot-local time in
   * scene-world axes. Detach sampling can read the same time again.
   */
  actorFrameAt?: (seconds: number) => IAutoMovieRigidTransform;
  /**
   * Production frame grid used by the layer's source frame.
   */
  frameRate: IAutoMovieProductionFrameRate;
  /**
   * Optional palette by emitted bone name.
   */
  partColors?: Readonly<Record<string, number>>;
}
