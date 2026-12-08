import type { INodeZlib } from "./INodeZlib";

interface IProcessWithZlib {
  getBuiltinModule?(id: "node:zlib"): INodeZlib | undefined;
}

let cached: INodeZlib | null | undefined;

/**
 * Resolve Node's built-in `node:zlib` module through the standard
 * `process.getBuiltinModule` runtime hook (Node.js >= 22.3), returning
 * `undefined` in browser hosts without adding any `node:` import.
 */
export function readNodeZlib(): INodeZlib | undefined {
  if (cached !== undefined) return cached ?? undefined;
  const host: { process?: IProcessWithZlib } = globalThis as {
    process?: IProcessWithZlib;
  };
  cached = host.process?.getBuiltinModule?.("node:zlib") ?? null;
  return cached ?? undefined;
}
