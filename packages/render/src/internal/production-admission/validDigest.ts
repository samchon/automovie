import { AutoMovieEngineSha256DigestPattern } from "@automovie/engine";

/** Render chunk and asset identities use the same prefixed spelling as Engine. */
export function validDigest(value: string): boolean {
  return AutoMovieEngineSha256DigestPattern.test(value);
}
