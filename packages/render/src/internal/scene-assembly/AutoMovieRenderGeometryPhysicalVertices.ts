import type { IAutoMovieMesh } from "@automovie/interface";
import type * as THREE from "three";

import { assertOwnablePhysicalVertexMetadata } from "./assertOwnablePhysicalVertexMetadata";
import { copyGeometryPhysicalVertices } from "./copyGeometryPhysicalVertices";
import { readPhysicalVertexMetadata } from "./readPhysicalVertexMetadata";
import { validateGeometryPhysicalVertices } from "./validateGeometryPhysicalVertices";

/**
 * Owned physical source correspondence on generated geometry, or readonly
 * source-pair decoding on an already-loaded static glTF geometry. Neither path
 * changes vertex attributes, opaque source IDs, nullable legacy incidence or
 * caller-owned imported records. Identity is not an anatomical certification.
 */
export class AutoMovieRenderGeometryPhysicalVertices {
  /**
   * Read an owned table, returning absence for an ordinary legacy geometry.
   * Present malformed/orphan wire data refuses instead of inferring identity.
   * glTF accessors may be interleaved: getters read the declared components,
   * whereas their backing array includes unrelated attributes and padding.
   */
  public static read(
    geometry: THREE.BufferGeometry,
  ): IAutoMovieMesh["physicalVertices"] {
    const input: IAutoMovieMesh["physicalVertices"] = readPhysicalVertexMetadata(geometry);
    if (input === undefined) return undefined;
    const result: NonNullable<IAutoMovieMesh["physicalVertices"]> =
      this.copy(input);
    this.validate(geometry, result);
    return result;
  }

  private static validate(
    geometry: THREE.BufferGeometry,
    result: NonNullable<IAutoMovieMesh["physicalVertices"]>,
  ): void {
    validateGeometryPhysicalVertices(geometry, result);
  }

  /**
   * Replace metadata on generated viewer-owned geometry after candidate
   * admission. Absence removes the prior table; explicit all-null remains.
   * Imported wire records refuse writes rather than changing caller state.
   * Validation belongs before the caller's atomic buffer publication.
   */
  public static writeOwned(
    geometry: THREE.BufferGeometry,
    metadata: IAutoMovieMesh["physicalVertices"],
  ): void {
    assertOwnablePhysicalVertexMetadata(geometry);
    if (metadata === undefined)
      delete geometry.userData.automovieMeshPhysicalVertices;
    else {
      const result: NonNullable<IAutoMovieMesh["physicalVertices"]> =
        this.copy(metadata);
      this.validate(geometry, result);
      geometry.userData.automovieMeshPhysicalVertices = result;
    }
  }

  private static copy(
    input: NonNullable<IAutoMovieMesh["physicalVertices"]>,
  ): NonNullable<IAutoMovieMesh["physicalVertices"]> {
    return copyGeometryPhysicalVertices(input);
  }
}
