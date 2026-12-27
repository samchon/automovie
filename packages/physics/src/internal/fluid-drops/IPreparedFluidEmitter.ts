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
  readonly halfGravity: number;

  /** The unit direction in which a drop is launched, by its number. It is reckoned once for each drop. */
  readonly launch: (index: number) => IAutoMovieVector3;
}
