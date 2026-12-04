import type { IAutoMovieVector3 } from "@automovie/interface";

/** Build points and rectangles in the navigation cases' horizontal plane. */
export namespace navigationMeshFixture {
  /** Return floor corners in near-left, far-left, far-right, near-right order. */
  export function rectangle(
    left: number,
    near: number,
    right: number,
    far: number,
  ): readonly IAutoMovieVector3[] {
    return [
      point(left, near),
      point(left, far),
      point(right, far),
      point(right, near),
    ];
  }

  /** Place an X/Z coordinate on the floor at Y = 0. */
  export function point(x: number, z: number): IAutoMovieVector3 {
    return { x, y: 0, z };
  }
}
