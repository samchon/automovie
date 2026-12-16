import assert from "node:assert/strict";
import { it } from "vitest";

import { photoCoefficientReader } from "./photoCoefficientReader";
import { shareCoefficients } from "./shareCoefficients";

it("shares an injected reader only while its model source is current", async () => {
  const load = photoCoefficientReader<ArrayBuffer>("face-v1.json.gz", shareCoefficients);
  const names: string[] = [];
  const first = async (name: string): Promise<ArrayBuffer> => {
    names.push(name);
    return new ArrayBuffer(1);
  };
  const second = async (): Promise<ArrayBuffer> => new ArrayBuffer(2);
  const pending = load(first);
  assert.equal(load(first), pending);
  assert.equal((await pending).byteLength, 1);
  assert.equal((await load(second)).byteLength, 2);
  assert.notEqual(await load(first), await pending);
  assert.deepEqual(names, ["face-v1.json.gz", "face-v1.json.gz"]);
});
