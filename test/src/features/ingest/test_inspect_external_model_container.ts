import { test_inspect_external_model_container as verify } from "../../../../packages/ingest/src/model/test_inspect_external_model_container.test";

/**
 * GLB field refusals remain attributable to their owning boundary, with an
 * accepted static mesh as the positive control.
 *
 * An external model arrives as opaque bytes from outside this project, so the
 * container header is the first thing standing between a host's file and the
 * ingest pipeline. Each refusal below names the exact field that disagrees --
 * the magic, the version, the declared length, the JSON chunk's alignment or
 * type, a truncated or unaligned trailing chunk, a second BIN chunk, and JSON
 * that is not decodable UTF-8 -- because an ingest failure that says only
 * "invalid model" leaves the author with a hex editor and no lead.
 *
 * Scenarios:
 *
 * 1. Header: bytes shorter than the mandatory header, a wrong magic, a version
 *    other than 2, and a declared length that disagrees with the resident
 *    bytes.
 * 2. JSON chunk: a zero length, an unaligned length, a chunk type that is not
 *    JSON, and a length reaching past the container.
 * 3. Trailing chunks: a truncated header, an unaligned length, a chunk that is not
 *    BIN, and a second BIN chunk.
 * 4. Payload and profile: JSON that is not valid UTF-8, an unsupported profile,
 *    and a path whose extension names no container at all.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls static byte inspection first on a real mesh-bearing positive control and then on individually malformed container fields, requiring their owning diagnostics; an invalid baseline or unrelated profile error cannot validate the negative cases.
 * @evidence contracts/development/testing.md#independent-expectations Authored GLB magic/version/length/alignment/chunk types and explicit glTF mesh POSITION storage define independent accepted and refused boundaries, including invalid UTF-8.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 4 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: Header: bytes shorter than the mandatory header, a wrong magic, a version other than 2, and a declared length that disagrees with the...).
 */
export function test_inspect_external_model_container(): void {
  verify();
}
