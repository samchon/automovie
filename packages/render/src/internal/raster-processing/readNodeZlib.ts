import type { INodeZlib } from "./INodeZlib";

/**
 * Resolve Node's built-in `node:zlib` module through the standard
 * `process.getBuiltinModule` runtime hook (Node.js >= 22.3), returning
 * `undefined` in browser hosts without adding any `node:` import.
 */
export function readNodeZlib(): INodeZlib | undefined {
  const host: { process?: IProcessWithZlib } = globalThis as {
    process?: IProcessWithZlib;
  };
  return host.process?.getBuiltinModule?.("node:zlib");
}

interface IProcessWithZlib {
  getBuiltinModule?(id: "node:zlib"): INodeZlib | undefined;
}
