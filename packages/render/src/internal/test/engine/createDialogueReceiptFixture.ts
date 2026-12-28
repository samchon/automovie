import { dialogueInput } from "@automovie/config/test-inputs";
import { AutoMovieGeometryCanonicalJson } from "@automovie/geometry";
import type {
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionTtsReceipt,
} from "@automovie/interface";
import { createHash } from "node:crypto";

/**
 * A generated line's mono Float32 WAVE bytes and a version 7 receipt that
 * admits against them.
 *
 * The PCM digest is Node's SHA-256 of the WAVE data chunk, so a receipt built
 * here checks the product's digest against an independent implementation. The
 * cache key follows the receipt's documented formula, also hashed by Node.
 * `edit` changes the receipt after its digests are computed, so a test can
 * break one field at a time.
 */
export function createDialogueReceiptFixture(props: {
  /** Line id. */
  line: string;
  /** Line text. */
  text: string;
  /** Mono samples at `sampleRate`. */
  samples: Float32Array;
  /** Model-native rate in samples per second. */
  sampleRate: number;
  /** Optional phoneme chunks on the native clock. */
  phonemeChunks?: IAutoMovieProductionPhonemeChunk[];
  /** Optional forced aligner record. */
  aligner?: IAutoMovieProductionTtsReceipt["aligner"];
  /** Optional change applied after the digests are computed. */
  edit?: (receipt: IAutoMovieProductionTtsReceipt) => void;
}): {
  pcm: Uint8Array;
  receipt: IAutoMovieProductionTtsReceipt;
  receiptBytes: Uint8Array;
} {
  const { pcm, data, request, generatorProvenance, generatedAt, sourceSampleRate, sourceSamples } =
    dialogueInput(props.text, props.samples, props.sampleRate);
  const receipt: IAutoMovieProductionTtsReceipt = {
    version: 7,
    line: props.line,
    ...request,
    cacheKey: sha256(
      AutoMovieGeometryCanonicalJson.canonicalize([
        request.text,
        request.model,
        request.modelRevision,
        request.conditioning,
        request.inferenceArguments,
      ]),
    ),
    generatorProvenance,
    generatedAt,
    sourceSampleRate,
    sourceSamples,
    pcmDigest: `sha256:${createHash("sha256").update(data).digest("hex")}`,
    ...(props.phonemeChunks === undefined
      ? {}
      : { phonemeChunks: props.phonemeChunks }),
    ...(props.aligner === undefined ? {} : { aligner: props.aligner }),
    runtimeAssets: [],
  };
  props.edit?.(receipt);
  return {
    pcm,
    receipt,
    receiptBytes: new TextEncoder().encode(JSON.stringify(receipt)),
  };
}

/** Node's SHA-256 of a UTF-8 string in the receipt's `sha256:` form. */
function sha256(text: string): string {
  return `sha256:${createHash("sha256").update(text, "utf8").digest("hex")}`;
}
