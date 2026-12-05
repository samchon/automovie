import type { IAutoMovieSampledChannel } from "@automovie/interface";
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Line,
  Mesh,
  Object3D,
  Points,
} from "three";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";
import { assert, test } from "../../../../../test/src/support/unit";
import { applySampledObjectMotion } from "./applySampledObjectMotion";

test("apply already sampled channels in parent-local transform and morph index order", (): void => {
  /** Assignments and comparisons here use exactly representable binary fractions. */
  const CHANNEL_TOLERANCE: number = 0;

  /** One point with the requested number of relative shape positions. */
  function morphGeometry(count: number): BufferGeometry {
    const geometry: BufferGeometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(3), 3),
    );
    geometry.morphAttributes.position = Array.from(
      { length: count },
      () => new BufferAttribute(new Float32Array(3), 3),
    );
    return geometry;
  }

  const parent: Group = new Group();
  const node: Group = new Group();
  parent.position.x = 100;
  parent.add(node);

  const mesh: Mesh = new Mesh(morphGeometry(1));
  const line: Line = new Line(morphGeometry(2));
  const points: Points = new Points(morphGeometry(3));
  points.morphTargetInfluences![2] = 0.75;
  node.add(mesh, line, points, new Object3D(), new Mesh());

  const samples: readonly (IAutoMovieSampledChannel | undefined)[] = [
    {
      channel: { kind: "node", node: "part", path: "translation" },
      value: [2, -3, 4],
    },
    undefined,
    {
      channel: { kind: "node", node: "part", path: "rotation" },
      value: [0.5, -0.5, 0.5, 0.5],
    },
    {
      channel: { kind: "node", node: "part", path: "scale" },
      value: [0.5, 2, 4],
    },
    {
      channel: { kind: "node", node: "part", path: "weights" },
      value: [0.25, 0.5],
    },
    {
      channel: { kind: "node", node: "absent", path: "translation" },
      value: [7, 8, 9],
    },
    {
      channel: {
        kind: "pointer",
        pointer: "/nodes/part/translation",
        valueType: "vec3",
      },
      value: [9, 8, 7],
    },
  ];
  const resolved: string[] = [];
  applySampledObjectMotion(samples, (id: string): Object3D | undefined => {
    resolved.push(id);
    return id === "part" ? node : undefined;
  });

  assert.deepEqual(
    resolved,
    [
    "part",
    "part",
    "part",
    "part",
    "absent",
  ],
    "only node channels reach the resolver",
  );
  assert.equal(
    (() =>
      vclose(node.position, { x: 2, y: -3, z: 4 }, CHANNEL_TOLERANCE) &&
      vclose(node.scale, { x: 0.5, y: 2, z: 4 }, CHANNEL_TOLERANCE))(),
    true,
    "parent-local translation and scale",
  );
  assert.equal(
    (() =>
      nclose(node.quaternion.x, 0.5, CHANNEL_TOLERANCE) &&
      nclose(node.quaternion.y, -0.5, CHANNEL_TOLERANCE) &&
      nclose(node.quaternion.z, 0.5, CHANNEL_TOLERANCE) &&
      nclose(node.quaternion.w, 0.5, CHANNEL_TOLERANCE))(),
    true,
    "quaternion components",
  );
  const meshWeights: number[] = mesh.morphTargetInfluences!;
  const lineWeights: number[] = line.morphTargetInfluences!;
  const pointWeights: number[] = points.morphTargetInfluences!;
  assert.equal(
    (() =>
      meshWeights.length === 1 &&
      lineWeights.length === 2 &&
      pointWeights.length === 3 &&
      nclose(meshWeights[0]!, 0.25, CHANNEL_TOLERANCE) &&
      nclose(lineWeights[0]!, 0.25, CHANNEL_TOLERANCE) &&
      nclose(lineWeights[1]!, 0.5, CHANNEL_TOLERANCE) &&
      nclose(pointWeights[0]!, 0.25, CHANNEL_TOLERANCE) &&
      nclose(pointWeights[1]!, 0.5, CHANNEL_TOLERANCE) &&
      nclose(pointWeights[2]!, 0.75, CHANNEL_TOLERANCE))(),
    true,
    "short and long morph targets",
  );
});
