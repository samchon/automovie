import { worldRootSha256 } from "./worldRootSha256";

export function hashWorldRootValue(value: unknown): string {
  return worldRootSha256(new TextEncoder().encode(JSON.stringify(value)));
}
