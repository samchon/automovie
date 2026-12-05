import { test_ingest_ppm_image as verify } from "../../../../packages/ingest/src/image/test_ingest_ppm_image.test";

/**
 * Raw P6 admission distinguishes raster bytes from header whitespace/comments.
 *
 * Scenarios:
 *
 * 1. A two-pixel P6 image with header comments preserves RGB bytes and transfer.
 * 2. A whitespace/'#' raster prefix is retained and returned storage is detached.
 * 3. Unsupported magic/maxval, malformed/truncated headers, trailing bytes and
 *    resource exhaustion refuse.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Executes the byte decoder, asserts exact decoded integer channels and detached ownership, and observes thrown errors for unsupported formats and budgets.
 * @evidence contracts/development/testing.md#independent-expectations The Netpbm P6 specification defines ASCII decimal dimensions, one post-maxval whitespace byte and exactly width times height RGB triplets; the handwritten six raster bytes are independent of the decoder.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 3 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: A two-pixel P6 image with header comments preserves RGB bytes and transfer.).
 */
export function test_ingest_ppm_image(): void {
  verify();
}
