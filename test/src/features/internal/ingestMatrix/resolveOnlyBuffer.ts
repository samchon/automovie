import { basePayload } from "./basePayload";

/**
 * Resolve only the declared static mesh sidecar to its independent twelve-byte
 * payload.
 */
export function resolveOnlyBuffer(uri: string): Uint8Array | null {
  return uri === "mesh.bin" ? basePayload() : null;
}
