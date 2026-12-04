import { test_ingest_document as verify } from "../../../../packages/ingest/src/document/test_ingest_document.test";

/**
 * Ingest a hand-built glTF {@link Document} into the core node graph and clips,
 * exercising all four reachable node kinds, representative references, and all
 * three glTF interpolation modes.
 *
 * The document: a `root` group with a `meshNode` (mesh) and `camNode` (camera)
 * child, plus a `bone` (skin joint), a `skinned` mesh+skin node, and an unnamed
 * node, all under the scene. One named animation drives three channels
 * (translation LINEAR, rotation STEP, scale CUBICSPLINE) and a second, unnamed,
 * empty animation.
 *
 * Scenarios:
 *
 * 1. Six glTF nodes yield six core nodes; the mesh/camera parents refer to the
 *    returned root id and the root is parentless. Decimal id spelling and the
 *    other scene-level parents are not asserted.
 * 2. Kind inference covers all four reachable kinds: a skin joint → `bone` (even
 *    though a mesh would otherwise win), a mesh node → `mesh`, a camera node →
 *    `camera`, everything else → `group`.
 * 3. Mesh, camera and skin references are present on their carriers; the mesh node
 *    has no camera or skin, an unnamed node remains unnamed, and the mesh
 *    translation's x component remains one. Other TRS components and exact
 *    resource indices are not observed.
 * 4. Each glTF animation becomes a clip; its channels become tracks whose channel
 *    targets the node by id with the right path, and whose interpolation maps
 *    LINEAR→linear, STEP→step, CUBICSPLINE→cubicspline. Clip duration is the
 *    latest keyframe time; the empty unnamed animation yields a null-named,
 *    zero-duration, trackless clip.
 * 5. A channel the sample pass could not replay is refused by its fault: a missing
 *    target, sampler, input or output, empty data, an output length off the
 *    path's arity, and keyframe times that do not strictly increase.
 * 6. A normalized 16-bit rotation output decodes to the unit quaternion it means
 *    rather than its raw integers.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls Document ingestion and observes node references, kind precedence, channel interpolation and decoded samples, then checks field-specific refusals for unreplayable channels.
 * @evidence contracts/development/testing.md#independent-expectations The authored graph defines parent relationships, while returned ids are used only to check referential consistency, not their index spelling; accessor values define interpolation vocabulary and sample arity independently. Normalized signed integers define exact decoded zero/one quaternion components; full TRS fidelity, resource-index identity and returned-array independence remain outside these assertions.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 6 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: Six glTF nodes yield six core nodes; the mesh/camera parents refer to the returned root id and the root is parentless. Decimal id spelling...).
 */
export function test_ingest_document(): void {
  verify();
}
