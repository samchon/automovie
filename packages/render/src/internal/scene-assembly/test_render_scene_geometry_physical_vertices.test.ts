import type { IAutoMovieMeshPhysicalVertices } from "@automovie/interface";
import { AutoMovieRenderGeometryPhysicalVertices } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import {
  BufferAttribute,
  BufferGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
} from "three";

import { throwsError } from "../../../../../tooling/test-runner/src/support/throwsError";

/**
 * Render geometry owns copies of generated physical source incidence and reads
 * imported incidence in the accessor's component order.
 *
 * Scenarios:
 *
 * 1. A generated table copies both source rows and references at write and read
 *    time. Clearing it restores legacy absence.
 * 2. Interleaved imported records ignore the neighbouring attribute. Word pair (1,
 *    0) denotes source 0, pair (0, 0) denotes a legacy vertex.
 * 3. The imported storage refuses writes and an orphan accessor refuses reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases identify the ownership checks, imported interleaved record layout, and refused accessor operations.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that generated data detaches from input and read results, interleaved incidence reads its own fields, and writes to imported storage and orphan reads are refused.
 * @evidence contracts/development/testing.md#independent-expectations Uses literal source rows and references, then checks the hand-written `(1, 0)` and `(0, 0)` pairs as source 0 and legacy absence.
 */
export function test_render_scene_geometry_physical_vertices(): void {
  const generated: BufferGeometry = geometry();
  const authored: IAutoMovieMeshPhysicalVertices = {
    sources: [{ domain: "opaque-source", id: 66991 }],
    vertices: [0, null],
  };
  const expected: IAutoMovieMeshPhysicalVertices = {
    sources: [{ domain: "opaque-source", id: 66991 }],
    vertices: [0, null],
  };
  AutoMovieRenderGeometryPhysicalVertices.writeOwned(generated, authored);
  authored.sources[0]!.id = 1;
  authored.vertices[0] = null;
  const read: IAutoMovieMeshPhysicalVertices =
    AutoMovieRenderGeometryPhysicalVertices.read(generated)!;
  TestValidator.equals("writing owns the supplied records", read, expected);
  read.sources[0]!.id = 2;
  read.vertices[1] = 0;
  TestValidator.equals(
    "reading owns the returned records",
    AutoMovieRenderGeometryPhysicalVertices.read(generated),
    expected,
  );
  AutoMovieRenderGeometryPhysicalVertices.writeOwned(generated, undefined);
  TestValidator.equals(
    "removed table stays absent",
    AutoMovieRenderGeometryPhysicalVertices.read(generated),
    undefined,
  );

  const imported: BufferGeometry = geometry();
  const wire: InterleavedBufferAttribute = new InterleavedBufferAttribute(
    new InterleavedBuffer(new Uint16Array([723, 1, 0, 824, 0, 0]), 3),
    2,
    1,
  );
  imported.setAttribute("_automovie_physical_source", wire);
  TestValidator.predicate(
    "a missing wire source table refuses",
    throwsError(
      () => AutoMovieRenderGeometryPhysicalVertices.read(imported),
      "Orphan physical source",
    ),
  );
  imported.userData.automoviePhysicalVertices = { sources: expected.sources };
  TestValidator.equals(
    "wire components follow the accessor stride",
    AutoMovieRenderGeometryPhysicalVertices.read(imported),
    expected,
  );
  TestValidator.predicate(
    "owned update refuses imported storage",
    throwsError(
      () =>
        AutoMovieRenderGeometryPhysicalVertices.writeOwned(imported, expected),
      "metadata is readonly",
    ),
  );
  TestValidator.predicate(
    "unchanged imported accessor",
    imported.getAttribute("_automovie_physical_source") === wire,
  );
}

/** A generated geometry carrying two resident XYZ vertices. */
function geometry(): BufferGeometry {
  const result: BufferGeometry = new BufferGeometry();
  result.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([0, 0, 0, 1, 2, 3]), 3),
  );
  return result;
}
