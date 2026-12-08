import type { INodeCrypto } from "./INodeCrypto";

interface IProcessWithCrypto {
  getBuiltinModule?(id: "node:crypto"): INodeCrypto | undefined;
}

let cached: INodeCrypto | null | undefined;

/**
 * Resolve Node's built-in `node:crypto` module through the standard
 * `process.getBuiltinModule` runtime hook (Node.js >= 22.3), returning
 * `undefined` in browser hosts without adding any `node:` import.
 */
export function readNodeCrypto(): INodeCrypto | undefined {
  if (cached !== undefined) return cached ?? undefined;
  const host: { process?: IProcessWithCrypto } = globalThis as {
    process?: IProcessWithCrypto;
  };
  cached = host.process?.getBuiltinModule?.("node:crypto") ?? null;
  return cached ?? undefined;
}
