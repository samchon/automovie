import { humanoidPayload } from "./humanoidPayload";

/** Resolve only the declared humanoid buffer to independent skin payload bytes. */
export function humanoidResolver(uri: string): Uint8Array | null {
  return uri === "human.bin" ? humanoidPayload() : null;
}
