import { AutoMovieEngineLoftTopology } from "@automovie/engine";

export namespace humanPolygonTopology {
  /*
   * Caller-owned numerical buffers; positions retain the caller's units.
   */
  export interface IContext {
    /*
     * Flat Cartesian positions in the assembler's metre frame.
     */
    positions: number[];

    /*
     * Flat triangle vertex indices.
     */
    indices: number[];
  }

  /*
   * Read one existing indexed vertex in the caller's unchanged units.
   */
  export function position(
    context: IContext,
    index: number,
  ): [number, number, number] {
    return [
      context.positions[3 * index]!,
      context.positions[3 * index + 1]!,
      context.positions[3 * index + 2]!,
    ];
  }

  /*
   * Join monotone cyclic phase rings using the original advancing-edge zipper.
   */
  export function zipper(
    context: IContext,
    lower: readonly number[],
    lowerPhases: readonly number[],
    upper: readonly number[],
    upperPhases: readonly number[],
  ): void {
    AutoMovieEngineLoftTopology.zipper(
      context.indices,
      lower,
      lowerPhases,
      upper,
      upperPhases,
    );
  }

  /*
   * Close an existing ring with the original oriented crown fan.
   */
  export function cap(
    context: IContext,
    ring: readonly number[],
    apex: number,
    top: boolean,
  ): void {
    AutoMovieEngineLoftTopology.cap(context.indices, ring, apex, top);
  }
}
