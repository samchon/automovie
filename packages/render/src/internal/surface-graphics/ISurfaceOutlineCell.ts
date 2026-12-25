import type * as THREE from "three";

/** One counter-clockwise triangle of a surface face, in the face's XZ plane. */
export interface ISurfaceOutlineCell {
  /** The first corner. */
  a: THREE.Vector2;

  /** The second corner. */
  b: THREE.Vector2;

  /** The third corner. */
  c: THREE.Vector2;

  /** The surface above the triangle; absent, the plane of the face. */
  relief?: ISurfaceOutlineCell.IRelief;
}
export namespace ISurfaceOutlineCell {
  /** Where the surface lies at the three corners. */
  export interface IRelief {
    /** Heights along the face's `+Y`, metres. */
    heights: readonly [number, number, number];

    /** Unit normals in the face's frame. */
    normals: readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3];

    /** What the triangle belongs to, so that a graphic can follow it. */
    body?: IBody;
  }

  /** The triangle of a drawn mesh. */
  export interface IBody {
    /** The mesh that draws it. */
    mesh: THREE.Mesh;

    /** Its vertices, in the order of the cell's corners. */
    vertices: readonly [number, number, number];

    /** A key for the place of each corner, shared by the triangles that meet there. */
    places: readonly [string, string, string];
  }
}
