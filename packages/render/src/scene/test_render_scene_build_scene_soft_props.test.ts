import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";
import {
  AutoMovieRenderCollisionSource,
  AutoMovieRenderThreeKind,
  type IAutoMovieRenderSceneSoftProps,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { buildSceneSoftProps } from "../internal/soft-surface/buildSceneSoftProps";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A cord uses a visible tube whose rings follow its particles, even when the
 * particles are not uniformly spaced.
 *
 * Scenarios:
 *
 * 1. Three particles with unequal segment lengths through a right-angle corner
 *    each have a ring centred at the particle with the supplied radius.
 * 2. Moving particles and removing consecutive duplicates preserve the Three.js
 *    tube attributes, bounds and collision source through a ring count change.
 * 3. A collapsed frame hides the same mesh and clears its collision source.
 *    Seeking back restores its tube.
 * 4. An omitted cord detaches. Rejected radii or particles leave the prior tube
 *    mounted.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names unequal cord segments, changes to the retained ring count, collapse and seek recovery, invalid updates and omission.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the soft props layer on a Three.js scene and submits typed cord states. Reads the mounted geometry, bounds and collision source through frame changes and refuses malformed inputs through the same layer.
 * @evidence contracts/development/testing.md#independent-expectations The authored particles set ring centres and collision coordinates. A native open Three.js tube supplies the expected attributes and bounds. A collapsed frame hides the existing mesh and clears its collision source. Invalid inputs leave the last valid instance intact, and omission detaches it.
 */
export function test_render_scene_build_scene_soft_props(): void {
  const centres: readonly THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(1 / 256, 0, 0),
    new THREE.Vector3(1 / 256, 0, 1 / 128),
  ];
  const radius: number = 1 / 1024;
  const frame: IAutoMovieRenderSoftPropFrame = {
    subject: "cord",
    status: "solved",
    cordRadius: radius,
    surface: {
      domain: "cord-lattice",
      step: 2,
      bounds: null,
      mesh: {
        positions: centres.flatMap((point: THREE.Vector3): number[] => [
          point.x,
          point.y,
          point.z,
        ]),
        normals: null,
        uvs: null,
        indices: [],
        skin: null,
      },
    },
  };
  const scene: THREE.Scene = new THREE.Scene();
  const layer: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
  try {
    layer.update([frame]);
    const mesh: THREE.Object3D | undefined = scene.getObjectByName("soft:cord");
    const initiallyProjected: boolean = hasTube(mesh, centres, radius);
    const moved: readonly THREE.Vector3[] = [
      new THREE.Vector3(0.13, 0.03, -0.04),
      new THREE.Vector3(0.09, 0.24, 0.17),
      new THREE.Vector3(0.21, -0.09, 0.14),
    ];
    for (const retained of [moved, [moved[0]!, moved[2]!], moved]) {
      const particles: THREE.Vector3[] = [retained[0]!, ...retained];
      particles.push(retained[retained.length - 1]!);
      const posedRadius: number = radius * 1.27;
      layer.update([
        {
          ...frame,
          cordRadius: posedRadius,
          surface: {
            ...frame.surface,
            mesh: {
              ...frame.surface.mesh,
              positions: particles.flatMap((point: THREE.Vector3): number[] =>
                point.toArray(),
              ),
            },
          },
        },
      ]);
      TestValidator.predicate(
        `the mounted cord matches Three.js with ${retained.length} retained rings`,
        () =>
          scene.getObjectByName("soft:cord") === mesh &&
          matchesThreeTube(mesh, retained, posedRadius),
      );
    }
    layer.update([
      {
        ...frame,
        surface: {
          ...frame.surface,
          step: 3,
          mesh: {
            ...frame.surface.mesh,
            positions: frame.surface.mesh.positions.map((): number => 0),
          },
        },
      },
    ]);
    const collapsedInPlace: boolean =
      mesh !== undefined &&
      AutoMovieRenderThreeKind.isMesh(mesh) &&
      !mesh.visible &&
      AutoMovieRenderCollisionSource.cord(mesh) === undefined &&
      mesh.userData.step === 3 &&
      scene.getObjectByName("soft:cord") === mesh;
    layer.update([frame]);
    TestValidator.predicate(
      "the indexed tube follows its particles before and after a collapsed frame",
      () =>
        initiallyProjected &&
        collapsedInPlace &&
        scene.getObjectByName("soft:cord") === mesh &&
        mesh?.userData.step === 2 &&
        hasTube(mesh, centres, radius),
    );
    const overflow: number[] = [...frame.surface.mesh.positions];
    overflow[4] = Number.MAX_VALUE;
    for (const [kind, positions] of [["out-of-range", overflow]] as const)
      TestValidator.error(`${kind} cord particles refuse`, (): void =>
        layer.update([
          {
            ...frame,
            surface: {
              ...frame.surface,
              step: 4,
              mesh: { ...frame.surface.mesh, positions },
            },
          },
        ]),
      );
    TestValidator.error("a cord radius must be positive", (): void =>
      layer.update([
        { ...frame, cordRadius: 0, surface: { ...frame.surface, step: 4 } },
      ]),
    );
    TestValidator.predicate(
      "refused frames leave the mounted cord at its last valid step",
      () =>
        scene.getObjectByName("soft:cord") === mesh &&
        mesh?.userData.step === 2 &&
        hasTube(mesh, centres, radius),
    );
    layer.update([]);
    TestValidator.equals("omitted cord is detached", scene.children.length, 0);
  } finally {
    layer.dispose();
  }
}

/** Compare the open tube and inspection source to the distinct input points. */
function matchesThreeTube(
  mesh: THREE.Object3D | undefined,
  centres: readonly THREE.Vector3[],
  radius: number,
): boolean {
  if (mesh === undefined || !AutoMovieRenderThreeKind.isMesh(mesh)) return false;
  const expected: THREE.TubeGeometry = new THREE.TubeGeometry(
    new (class extends THREE.Curve<THREE.Vector3> {
      public constructor() {
        super();
      }

      public override getPointAt(
        u: number,
        target: THREE.Vector3,
      ): THREE.Vector3 {
        return target.copy(centres[Math.round(u * (centres.length - 1))]!);
      }

      public override getTangentAt(
        u: number,
        target: THREE.Vector3,
      ): THREE.Vector3 {
        const from: number = Math.min(
          centres.length - 2,
          Math.round(u * (centres.length - 1)),
        );
        return target.subVectors(centres[from + 1]!, centres[from]!).normalize();
      }
    })(),
    centres.length - 1,
    radius,
  );
  try {
    expected.computeBoundingBox();
    const box: THREE.Box3 = expected.boundingBox!;
    const sphere: THREE.Sphere = mesh.geometry.boundingSphere!;
    const cord: AutoMovieRenderCollisionSource.ICord | undefined =
      AutoMovieRenderCollisionSource.cord(mesh);
    return (
      mesh.visible &&
      cord?.radius === radius &&
      matchesNumbers(
        cord.points,
        centres.flatMap((point: THREE.Vector3): number[] => point.toArray()),
      ) &&
      matchesNumbers(
        sphere.center.toArray(),
        box.getCenter(new THREE.Vector3()).toArray(),
      ) &&
      nclose(sphere.radius, box.min.distanceTo(box.max) / 2, 0) &&
      matchesNumbers(
        mesh.geometry.getIndex()!.array,
        expected.getIndex()!.array,
      ) &&
      ["position", "normal", "uv"].every(
        (attribute: string): boolean =>
          matchesNumbers(
            mesh.geometry.getAttribute(attribute).array,
            expected.getAttribute(attribute).array,
          ),
      )
    );
  } finally {
    expected.dispose();
  }
}

/** Both sides already contain the rounded SDK values, so require zero error. */
function matchesNumbers(
  actual: ArrayLike<number>,
  expected: ArrayLike<number>,
): boolean {
  return (
    actual.length === expected.length &&
    Array.from(expected).every((value: number, index: number): boolean =>
      nclose(actual[index]!, value, 0),
    )
  );
}

/** Observe the indexed rings against their authored world-space centres. */
function hasTube(
  mesh: THREE.Object3D | undefined,
  centres: readonly THREE.Vector3[],
  radius: number,
): boolean {
  if (
    mesh === undefined ||
    !AutoMovieRenderThreeKind.isMesh(mesh) ||
    !mesh.visible
  )
    return false;
  const geometry: THREE.BufferGeometry = mesh.geometry;
  const vertex: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const ringSize: number = vertex.count / centres.length;
  const opposite: number = (ringSize - 1) / 2;
  if (opposite < 2 || (geometry.getIndex()?.count ?? 0) === 0) return false;

  const first: THREE.Vector3 = new THREE.Vector3();
  const other: THREE.Vector3 = new THREE.Vector3();
  return centres.every((centre: THREE.Vector3, ring: number): boolean => {
    const start: number = ringSize * ring;
    first.fromBufferAttribute(vertex, start);
    other.fromBufferAttribute(vertex, start + opposite);
    if (first.add(other).multiplyScalar(0.5).distanceTo(centre) > 1e-9)
      return false;
    for (let side: number = 0; side < ringSize; ++side) {
      other.fromBufferAttribute(vertex, start + side);
      if (!nclose(other.distanceTo(centre), radius, 1e-9)) return false;
    }
    return true;
  });
}
