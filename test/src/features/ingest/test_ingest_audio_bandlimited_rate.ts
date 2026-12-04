import { test_ingest_audio_bandlimited_rate as verify } from "../../integration/ingest/test_ingest_audio_bandlimited_rate";

/**
 * Converting a WAVE source's rate leaves no spectral image above the source's
 * Nyquist frequency.
 *
 * Scenarios:
 *
 * 1. A 1 s 10 kHz sine at 24 kHz converted to 48 kHz has its largest component
 *    above 12 kHz at least 60 dB below the tone.
 * 2. Converting the same bytes twice gives identical samples.
 * 3. The converted length is round(24000 × 48000 / 24000) = 48000 samples.
 * 4. The shared Kaiser evaluator matches three nonzero order-zero Bessel reference
 *    values and returns one at zero.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists the tone, the measured band and the 60 dB requirement, the repeat and the length.
 * @evidence contracts/development/testing.md#behavioral-verification Runs ingest's public decoder on WAVE bytes and measures the output spectrum. Linear interpolation leaves the 14 kHz image of a 10 kHz tone about 20 dB down, so it fails.
 * @evidence contracts/development/testing.md#independent-expectations The 60 dB bound and the 12 kHz edge come from the requirement; the spectrum is a direct DFT under a 4-term Blackman-Harris window, whose −92 dB sidelobes keep the tone's own leakage below the bound.
 */
export function test_ingest_audio_bandlimited_rate(): void {
  verify();
}
