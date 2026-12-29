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
    if (bend < 0 || mass < 0 || carried < 0 || mass + carried === 0 || gravity <= 0)
      throw new RangeError("Sheet bending needs nonnegative stiffness and loads, positive weight and gravity.");
    let area: number = 0;
    for (const { area: panelArea } of forms) {
      if (panelArea <= 0) throw new RangeError("Each sheet panel needs positive area.");
      area += panelArea;
    }
    if (area === 0) throw new RangeError("A sheet needs at least one panel.");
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
    if (mass < 0 || spread < 0) throw new RangeError("Sheet loads must be nonnegative.");
    const area: number = AutoMovieGeometrySheetMeshOperations.measureSheetArea(points, triangles);
    if (area <= 0) throw new RangeError("Sheet density needs positive area.");
    return (mass + spread) / area;
  }
}
