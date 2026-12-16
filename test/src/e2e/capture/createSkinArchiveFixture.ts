import { createHash } from "node:crypto";

/** Encode the expected wire bytes independently of the host's preparation child. */
export function createSkinArchiveFixture(
  identity: string,
  fill: number = 7,
  version: string = "1",
): Buffer {
  const header = Buffer.from(
    JSON.stringify({ __metadata__: { version, identity, skin: "{}" } }),
  );
  const padding = Buffer.alloc((8 - (header.length % 8)) % 8, 0x20);
  const length = Buffer.alloc(8);
  length.writeBigUInt64LE(BigInt(header.length + padding.length));
  const data = Buffer.concat([length, header, padding, Buffer.alloc(8, fill)]);
  return Buffer.concat([data, createHash("sha256").update(data).digest()]);
}
