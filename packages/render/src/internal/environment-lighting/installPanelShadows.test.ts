import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { installPanelShadows } from "./installPanelShadows";

test("each area light is darkened once by the map that stands at its centre", (): void => {
  installPanelShadows();
  installPanelShadows();
  const chunk: string = THREE.ShaderChunk.lights_fragment_begin;
  assert.equal(chunk.split("float panelOpen[").length, 2);
  const taken: number = chunk.indexOf("rectAreaLight = rectAreaLights[ i ];");
  const darkened: number = chunk.indexOf("rectAreaLight.color *= panelOpen[ i ];");
  assert.ok(chunk.indexOf("float panelOpen[") < taken && taken < darkened);
  assert.ok(darkened < chunk.indexOf("RE_Direct_RectArea( rectAreaLight"));
});
