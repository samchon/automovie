import { AutoMovieEnginePicture } from "@automovie/engine";

export function worldRootSha256(bytes: Uint8Array): string {
  return AutoMovieEnginePicture.digestAutoMovieBytes(bytes).slice(
    "sha256:".length,
  );
}
