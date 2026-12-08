import type { INodeBufferConstructor } from "./INodeBufferConstructor";

/**
 * Read Node's global `Buffer` constructor when available, returning
 * `undefined` in browser hosts without importing any `node:` built-in.
 */
export function readNodeBuffer(): INodeBufferConstructor | undefined {
  const host: { Buffer?: INodeBufferConstructor } = globalThis as {
    Buffer?: INodeBufferConstructor;
  };
  return host.Buffer;
}
