import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";

/**
 * What an update of a population shows. The members in `visible`, `culled`,
 * `removed` and `hidden` are together all that no hero replaces for the whole shot.
 */
export interface IAutoMovieRenderPopulationStats {
  /** Members in shown batches, by the name of their level of detail. */
  visible: Record<IAutoMovieCompiledFormationLod["tier"], number>;

  /** Heroes inside the picture. */
  visibleHeroes: number;

  /** Members of the batches outside the picture. */
  culled: number;

  /** Members that a cue has taken out of the shot, or a timed hero replaces, at this time. */
  removed: number;

  /**
   * Members that are never drawn: hidden by the design, flat, or of a prototype
   * without a model.
   */
  hidden: number;

  /** Members that a node of the scene shows, for the whole shot or a part of it. */
  heroes: number;
}
