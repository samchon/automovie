import { test_ingest_sound_receipt_admission as verify } from "../../../../packages/ingest/src/audio/test_ingest_sound_receipt_admission.test";

/**
 * A generated line's receipt is admitted only against its own line and bytes.
 *
 * Scenarios:
 *
 * 1. A valid version 7 receipt for 2400 samples at 24 kHz is admitted, and its
 *    line decodes to round(2400 × 48000 / 24000) = 4800 samples at 48 kHz.
 * 2. A changed PCM digest, sample count, text, line id, cache key and an
 *    out-of-range phoneme chunk are each refused, naming the field.
 * 3. An overlapping chunk, a version 6 receipt and a stereo file are refused,
 *    naming `phonemeChunks[1]`, `version` and `sourceSampleRate`.
 * 4. A receipt with one-phoneme chunks and an aligner record is admitted.
 * 5. The same valid receipt refuses a zero or negative output rate.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists each admitted and refused receipt and the field each refusal names.
 * @evidence contracts/development/testing.md#behavioral-verification Runs ingest's `AutoMovieIngestAudio.admitReceipt` on fixture bytes; a check that let any changed field through, or named the wrong field, fails.
 * @evidence contracts/development/testing.md#independent-expectations The fixture uses Node's SHA-256 to digest the bytes and request. The decoded length follows the ratio of two sample rates, and changing only the output rate to zero or a negative value must refuse before interpolation.
 */
export function test_ingest_sound_receipt_admission(): void {
  verify();
}
