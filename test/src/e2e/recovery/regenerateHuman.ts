import {
  AutoMovieHumanParameters,
  AutoMovieHumanCanonicalBody as Body,
} from "@automovie/human";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";

import type { IRegeneration } from "./IRegeneration";

/** Sample the stock polygon without a renderer or an inference session. */
export function regenerateHuman(
  { parameters }: AutoMovieHumanParameters.IAdmission, exportRig: boolean = false,
): IRegeneration {
  const body = Body.prepare(parameters, { id: "subject", mass: 65 });
  const drawing = AutoMovieRenderHumanPolygon.build(Body.display(body));
  try {
    drawing.object.updateMatrixWorld(true);
    const parts: Record<string, number[]> = {};
    const rig: IRegeneration["rig"] = exportRig
      ? { skeleton: body.skeleton, modules: {}, bent: {} }
      : undefined;
    const carriers = rig &&
      new Map(body.joints.map(({ bone, carrier }) => [bone, carrier]));
    const point = new THREE.Vector3();
    for (const [id, mesh] of drawing.parts) {
      const position = mesh.geometry.getAttribute("position");
      const vertices: number[] = [];
      for (let i = 0; i < position.count; ++i) {
        point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
        vertices.push(point.x, point.y, point.z);
      }
      parts[id] = vertices;
      if (rig && carriers) {
        const carrier = carriers.get(id);
        const index = mesh.geometry.getIndex();
        assert.ok(carrier && index, id);
        rig.modules[id] = { carrier, indices: Array.from(index.array) };
      }
    }
    if (rig) {
      drawing.setPose(
        Body.display(body, {
          skeleton: body.skeleton.id,
          root: null,
          joints: [
            { bone: "leftLowerArm", flexion: 90, abduction: null, twist: null },
          ],
        }),
      );
      drawing.object.updateMatrixWorld(true);
      for (const [id, mesh] of drawing.parts) {
        const attribute = mesh.geometry.getAttribute("position");
        const vertices: number[] = [];
        for (let i = 0; i < attribute.count; ++i) {
          point.fromBufferAttribute(attribute, i).applyMatrix4(
            mesh.matrixWorld,
          );
          vertices.push(point.x, point.y, point.z);
        }
        rig.bent[id] = vertices;
      }
    }
    const spine = body.joints.find(({ bone }) => bone === "spine");
    const chest = body.joints.find(({ bone }) => bone === "chest");
    assert.ok(spine && chest);
    return {
      parameters,
      joints: body.joints.flatMap((joint) => joint.position),
      spineHeight: spine.position[1],
      chestHeight: chest.position[1],
      parts,
      rig,
    };
  } finally {
    drawing.dispose();
  }
}

if (require.main === module) {
  const identities: string[] = JSON.parse(readFileSync(0, "utf8"));
  const restored = identities.map((identity: string): IRegeneration => {
    const admitted = AutoMovieHumanParameters.restore(identity);
    if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
    assert.equal(admitted.value.identity, identity);
    return regenerateHuman(
      admitted.value,
      admitted.value.parameters.body.anatomy.stature !== undefined,
    );
  });
  process.stdout.write(JSON.stringify(restored));
}
