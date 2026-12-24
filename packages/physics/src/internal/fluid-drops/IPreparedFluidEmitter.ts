import type {
  IAutoMovieFluidEmitter,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Fixed nozzle and launch inputs shared by reads of one emitter. */
export interface IPreparedFluidEmitter {
  readonly declared: IAutoMovieFluidEmitter;
  readonly cell: number;
  readonly x: number;
  readonly bedY: number;
  readonly z: number;
  readonly axis: IAutoMovieVector3;
  readonly halfGravity: number;
}
