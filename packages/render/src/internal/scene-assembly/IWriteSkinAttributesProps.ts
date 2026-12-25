import type { IAutoMovieMeshSkin } from "@automovie/interface";
import type * as THREE from "three";

import type { IOwnedResource } from "./IOwnedResource";

/** A binding to upload and the geometry that takes it. */
export interface IWriteSkinAttributesProps {
  /** The geometry that receives the attributes. */
  readonly geometry: THREE.BufferGeometry;

  /** Joint indices and weights, `width` for each vertex. */
  readonly binding: Pick<IAutoMovieMeshSkin, "boneIndices" | "weights">;

  /** Influences stored for each vertex. */
  readonly width: number;

  /** Register a resource that the build owns until it returns. */
  readonly own: <Resource extends IOwnedResource>(
    resource: Resource,
  ) => Resource;
}
