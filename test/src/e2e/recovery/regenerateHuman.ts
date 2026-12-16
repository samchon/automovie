import { AutoMovieHumanCanonicalBody as Body, AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieRecoveryHumanPhoto as HumanPhoto } from "@automovie/recovery";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";

import type { IRegeneration } from "./IRegeneration";

/** Sample the stock polygon without a renderer or an inference session. */
export function regenerateHuman(parameters: IAutoMovieHumanParameters): IRegeneration {
  const admitted = AutoMovieHumanParameters.admit(parameters);
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const body = Body.prepare(admitted.value.parameters, { id: "subject", mass: 65 });
  const drawing = AutoMovieRenderHumanPolygon.build(Body.display(body));
  try {
    drawing.object.updateMatrixWorld(true);
    const parts: Record<string, number[]> = {};
    const point = new THREE.Vector3();
    for (const [id, mesh] of drawing.parts) {
      const position = mesh.geometry.getAttribute("position");
      const vertices: number[] = [];
      for (let i = 0; i < position.count; ++i) {
        point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
        vertices.push(point.x, point.y, point.z);
      }
      parts[id] = vertices;
    }
    const spine = body.joints.find(({ bone }) => bone === "spine");
    assert.ok(spine);
    return {
      parameters: admitted.value.parameters, joints: body.joints.flatMap((joint) => joint.position),
      spineHeight: spine.position[1], parts,
    };
  } finally {
    drawing.dispose();
  }
}

if (require.main === module) {
  const proposals: HumanPhoto.IProposal[] = JSON.parse(readFileSync(0, "utf8"));
  process.stdout.write(JSON.stringify(proposals.map((proposal) => regenerateHuman(HumanPhoto.parameters(proposal)))));
}
