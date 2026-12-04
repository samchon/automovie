import { test_ingest_external_model_validation_matrix as verify } from "../../../../packages/ingest/src/model/test_ingest_external_model_validation_matrix.test";

/**
 * Pin external-model structural, payload and humanoid boundaries without host processes.
 *
 * Scenarios:
 *
 * 1. Structural and accessor field twins retain their original valid and malformed distinctions.
 * 2. Resident URI/GLB payload and sparse/matrix boundaries retain their original byte-derived expectations.
 * 3. Humanoid/VRM mappings retain their original valid, malformed and version-migration cases.
 * 4. A negative FLOAT skin influence is refused even when a positive influence makes their sum exactly one.
 * 5. Base64 image payload twins differ only in unused terminal bits for one and two padding characters.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Every named fact runs the public byte inspector and requires successful admission, a specific returned mapping, or a field-specific refusal; the FLOAT case catches negative influence cancellation. Acceptance-only facts establish that the declared input is admitted, without claiming its full returned inventory or rendered result.
 * @evidence contracts/development/testing.md#independent-expectations Field/value expectations derive from glTF/GLB storage and profile contracts; the weight vector has an independently chosen negative component with an exactly positive sum. RFC 4648 section 3.5 defines zero unused bits: AQ==/AQI= are canonical, while AR==/AQJ= decode to the same bytes with nonzero unused bits. Sparse/matrix cases check structural byte admission rather than decoded geometry, and one-byte image payloads check presence rather than media validity.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 5 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: Structural and accessor field twins retain their original valid and malformed distinctions.).
 */
export function test_ingest_external_model_validation_matrix(): void {
  verify();
}
