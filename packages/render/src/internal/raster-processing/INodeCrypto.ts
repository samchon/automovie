/**
 * Subset of Node's `node:crypto` module used for FIPS 180-4 SHA-256 digests
 * when running on Node.js without importing a Node built-in.
 */
export interface INodeCrypto {
  /** Create an incremental SHA-256 hash context. */
  createHash(algorithm: "sha256"): INodeSha256Hash;
}

interface INodeSha256Hash {
  update(data: Uint8Array): INodeSha256Hash;
  digest(encoding: "hex"): string;
}
