import {
  EquirectangularReflectionMapping,
  LinearSRGBColorSpace,
  SRGBColorSpace,
  Texture,
} from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { configureEnvironmentTexture } from "./configureEnvironmentTexture";

test("retires the old conversion before requesting an upload for new settings", () => {
  const texture = new Texture();
  const prior = [texture.mapping, texture.colorSpace, texture.version];
  const retired: unknown[][] = [];
  texture.addEventListener("dispose", () => {
    retired.push([texture.mapping, texture.colorSpace, texture.version]);
  });

  configureEnvironmentTexture(texture, SRGBColorSpace);
  configureEnvironmentTexture(texture, SRGBColorSpace);
  assert.deepEqual(retired, [prior]);
  assert.equal(texture.mapping, EquirectangularReflectionMapping);
  assert.equal(texture.colorSpace, SRGBColorSpace);
  assert.equal(texture.version, 1);

  configureEnvironmentTexture(texture, LinearSRGBColorSpace);
  assert.deepEqual(retired, [
    prior,
    [EquirectangularReflectionMapping, SRGBColorSpace, 1],
  ]);
  assert.equal(texture.mapping, EquirectangularReflectionMapping);
  assert.equal(texture.colorSpace, LinearSRGBColorSpace);
  assert.equal(texture.version, 2);
});
