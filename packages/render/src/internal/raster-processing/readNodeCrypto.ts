import type { INodeCrypto } from "./INodeCrypto";

/**
 * Resolve Node's built-in `node:crypto` module through the standard
 * `process.getBuiltinModule` runtime hook (Node.js >= 22.3), returning
 * `undefined` in browser hosts without adding any `node:` import.
 */
export function readNodeCrypto(): INodeCrypto | undefined {
  const host: { process?: IProcessWithCrypto } = globalThis as {
    process?: IProcessWithCrypto;
  };
  return host.process?.getBuiltinModule?.("node:crypto");
}

interface IProcessWithCrypto {
  getBuiltinModule?(id: "node:crypto"): INodeCrypto | undefined;
}
