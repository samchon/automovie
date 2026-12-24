import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentLayer } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { it } from "vitest";

import { AutoMovieRenderGarment } from "../../film";
import { buildSceneSoftProps } from "./buildSceneSoftProps";

function layer(subject: string): IAutoMovieGarmentLayer {
  return {
    finish:{id:"cloth",baseColor:{r:0.2,g:0.3,b:0.4,a:1,hex:null},metallic:0,roughness:0.7},
    history:{subject,item:"coat",cut:"m",material:"cloth",start:0,end:1,
      sample(t: number) {
        if (!(t >= 0 && t <= 1)) return null;
        return {time:t,support:t<1?"hand":"wearer",surface:{domain:subject,step:0,
          bounds:{min:{x:0,y:0,z:t},max:{x:1,y:1,z:t}},
          mesh:{positions:[0,0,t,1,0,t,0,1,t,0,1,t,1,0,t,1,1,t],
            normals:[0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1],
            indices:[0,1,2,3,4,5],uvs:[0,0,1,0,0,1,2,1,3,0,3,1],skin:null}}};
      }},
  };
}

it("uploads two subjects on one clock and disposes their projections", () => {
  const read = AutoMovieRenderGarment.prepare([layer("a"),layer("b")]);
  const scene: THREE.Scene = new THREE.Scene();
  const mounted = buildSceneSoftProps(scene);
  mounted.update(read(1));
  const first = scene.children[0];
  assert.ok(first instanceof THREE.Mesh && first.castShadow && first.receiveShadow);
  assert.equal(scene.children.length,2);
  mounted.update(read(0.5));
  assert.equal(first,scene.children[0]);
  assert.ok(nclose(first.geometry.getAttribute("position").getZ(3),0.5,1e-6));
  assert.ok(nclose(first.geometry.getAttribute("uv").getX(3),2,1e-6));
  assert.ok(nclose(first.material.color.r,0.2,1e-6));
  assert.deepEqual(read.faults, []);
  assert.deepEqual(read(2), []);
  assert.equal(read.faults.length, 2);
  assert.match(read.faults[0]!, /"a" is not drawn, because it has no cloth at 2 s/u);
  mounted.dispose();
  assert.equal(scene.children.length,0);
});

it("draws a garment in the whole material its finish states", () => {
  const sheer: IAutoMovieGarmentLayer = layer("sheer");
  sheer.finish.baseColor.a = 0.5;
  const lined: IAutoMovieGarmentLayer = {
    ...layer("lined"),
    finish: { ...layer("lined").finish, doubleSided: false, opacity: 0.8,
      sheen: { color: { r: 1, g: 0.5, b: 0, a: null, hex: null }, roughness: 0.4 },
      normalTexture: "weave" },
  };
  const [first, second] = AutoMovieRenderGarment.prepare([sheer, lined])(0);
  assert.equal(first!.material!.opacity, 0.5);
  assert.equal(first!.material!.doubleSided, true);
  assert.deepEqual(second!.material, {
    name: null, emissive: null, baseColorTexture: null, ...lined.finish,
  });
});

it("draws the first of two garments of one name and a finish within its range, and names both", () => {
  const a = layer("same");
  a.finish.baseColor.a = 1.5;
  a.finish.metallic = -1;
  const read = AutoMovieRenderGarment.prepare([a, layer("same"), { ...layer("other"), finish: { ...layer("other").finish, id: "silk" } }]);
  const frames = read(0);
  assert.deepEqual(frames.map(({ subject }) => subject), ["same", "other"]);
  assert.deepEqual([frames[0]!.material!.opacity, frames[0]!.material!.metallic], [1, 0]);
  assert.equal(read.faults.length, 3);
});
