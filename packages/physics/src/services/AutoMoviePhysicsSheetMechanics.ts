import { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Bending resolution and distributed mass of a thin sheet at rest. */
export namespace AutoMoviePhysicsSheetMechanics {
  /** The undeformed panels and everything that loads them during bending. */
  export interface ICellLengthProps {
    /** Bending stiffness, N m. */
    readonly bend: number;
    /** Bare mass, kg. */
    readonly mass: number;
    /** Total carried mass, kg, including concentrated loads. */
    readonly carried: number;
    /** Middle planes of the panels before joining. */
    readonly forms: readonly Pick<AutoMovieGeometrySheetMeshOperations.ISheetForm, "area">[];
    /** Magnitude of gravity, m/s². */
    readonly gravity: number;
  }

  /** The actual triangulation and the mass that it carries uniformly. */
  export interface IDensityProps {
    /** Bare mass, kg. */
    readonly mass: number;
    /** Distributed load alone, kg. */
    readonly spread: number;
    /** Rest points in metres. */
    readonly points: readonly IAutoMovieVector3[];
    /** Triples indexing the rest points. */
    readonly triangles: Uint32Array;
  }

  /** Half the gravito-elastic bending length in metres, giving two cells per fold. */
  export function cellLength(
    { bend, mass, carried, forms, gravity }: ICellLengthProps,
  ): number {
    const area: number = forms.reduce((sum, form) => sum + form.area, 0);
    return AutoMovieGeometrySheetMeshOperations.bendingCellLength(
      bend,
      (mass + carried) / area,
      gravity,
    );
  }

  /** Kilograms per square metre after joining panels, excluding point loads. */
  export function density(
    { mass, spread, points, triangles }: IDensityProps,
  ): number {
    return (mass + spread) /
      AutoMovieGeometrySheetMeshOperations.measureSheetArea(points, triangles);
  }
}
