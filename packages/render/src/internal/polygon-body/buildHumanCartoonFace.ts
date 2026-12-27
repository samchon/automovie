import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import { bindCollisionIntangible } from "../collision-inspection/bindCollisionIntangible";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { CARTOON_EYE_SPHERE_TEMPLATE } from "./CARTOON_EYE_SPHERE_TEMPLATE";
import { CARTOON_PUPIL_SPHERE_TEMPLATE } from "./CARTOON_PUPIL_SPHERE_TEMPLATE";
import type { IBuildHumanCartoonFaceResult } from "./IBuildHumanCartoonFaceResult";
import type { ICartoonActions } from "./ICartoonActions";
import { buildCappedCartoonStroke } from "./buildCappedCartoonStroke";
import { closeCartoonMouth } from "./closeCartoonMouth";
import { mountHumanCartoonMark } from "./mountHumanCartoonMark";
import { prepareCartoonMarkWriter } from "./prepareCartoonMarkWriter";
import { readCartoonActions } from "./readCartoonActions";

/**
 * Build an owned cartoon face for a polygon head attachment.
 *
 * Add the result to the posed head group once. The group uses head-local
 * metres with +X to the left, +Y up and +Z ahead. Marks follow the shell front and
 * stay inside its projected silhouette. By default the bounds determine their
 * positions. A supplied stock anchor replaces its mark's default site.
 * A figure uses closed marks with fitted joins. Standalone marks are visual only.
 *
 * The face reads the FACS names in {@link AutoMovieRenderHumanCartoon.ActionUnit}.
 * Gaze moves the pupils, and jaw displacement moves the mouth. A later
 * placement writes new positions into the same marks, because every mark keeps
 * its topology and the mouth has one geometry for each of its two.
 *
 * @param head Local polygon bounds and front query, with optional anchors.
 * @param expression Sided action units; omission means neutral.
 * @param pose Finite eye angles in degrees and jaw displacements in
 *   millimetres.
 * @param solid True for a figure that binds the fitted head and mark joins.
 * @returns Owned face geometry, explicit unsupported fields, its placement and
 *   its disposer.
 * @throws {Error} On invalid bounds, duplicate or invalid activations, or a
 *   mark whose front cannot be resolved.
 */
export function buildHumanCartoonFace(
  head: AutoMovieRenderHumanCartoon.IHeadBounds,
  expression?: AutoMovieRenderHumanCartoon.IExpression,
  pose?: AutoMovieRenderHumanCartoon.IHeadPose,
  solid: boolean = false,
): IBuildHumanCartoonFaceResult {
  const extent: THREE.Vector3 = new THREE.Vector3(...head.max).sub(
    new THREE.Vector3(...head.min),
  );
  if (Math.min(extent.x, extent.y, extent.z) <= 0)
    throw new Error("Cartoon face needs positive polygon head bounds");

  const centreY: number = (head.min[1] + head.max[1]) / 2;
  const centreX: number = (head.min[0] + head.max[0]) / 2;
  const front: number = head.max[2] + extent.z * 0.012;
  const object: THREE.Group = new THREE.Group();
  object.name = "human.cartoon.face";
  const geometries: THREE.BufferGeometry[] = [];
  const ink: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    color: 0x15202a,
    side: THREE.DoubleSide,
  });
  const white: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    color: 0xfffbf0,
  });
  const noseMaterial: THREE.MeshStandardMaterial =
    new THREE.MeshStandardMaterial({
      color: 0xd99a63,
      roughness: 0.9,
      flatShading: true,
    });
  const writers: ((
    actions: ICartoonActions,
    pose: AutoMovieRenderHumanCartoon.IHeadPose | undefined,
  ) => void)[] = [];

  /** Release the face's geometries and three shared materials. */
  function dispose(): void {
    geometries.forEach((geometry: THREE.BufferGeometry): void =>
      geometry.dispose(),
    );
    ink.dispose();
    white.dispose();
    noseMaterial.dispose();
  }

  /** Read an admitted sided action, with omitted units neutral. */
  function au(
    actions: ICartoonActions,
    unit: AutoMovieRenderHumanCartoon.ActionUnit,
    side: number,
  ): number {
    return actions.intensities.get(unit)?.[side] ?? 0;
  }

  /** Add one named mark. */
  function mesh(
    name: string,
    material: THREE.Material,
    geometry?: THREE.BufferGeometry,
  ): THREE.Mesh {
    const part: THREE.Mesh = new THREE.Mesh(geometry, material);
    if (geometry !== undefined) geometries.push(geometry);
    part.name = "human.cartoon." + name;
    object.add(part);
    return part;
  }

  /** Write unmounted positions into the geometry a mark keeps for their topology. */
  function copyPositions(
    kept: THREE.BufferGeometry,
    source: THREE.BufferGeometry,
  ): void {
    readBufferAttribute(kept, "position").copyArray(
      readBufferAttribute(source, "position").array,
    );
  }

  /** Give a mark drawn positions, keeping its first geometry of that topology. */
  function redraw(
    part: THREE.Mesh,
    kept: THREE.BufferGeometry | undefined,
    drawn: THREE.BufferGeometry,
  ): THREE.BufferGeometry {
    if (kept === undefined) geometries.push(drawn);
    else copyPositions(kept, drawn);
    part.geometry = kept ?? drawn;
    return part.geometry;
  }

  /** Lower rims of the resting eyes. */
  const eyeRims: number[] = [];
  // White eye marks contract with closure; a separate pupil expresses gaze.
  for (const side of [0, 1]) {
    const sign: number = side === 0 ? 1 : -1;
    const name: string = side === 0 ? "left" : "right";
    const anchor: readonly [x: number, y: number] | undefined =
      side === 0 ? head.anchors?.leftEye : head.anchors?.rightEye;
    const eyeY: number = anchor?.[1] ?? centreY + extent.y * 0.115;
    const eyeX: number = anchor?.[0] ?? centreX + sign * extent.x * 0.235;
    const eyeHeight: number = extent.y * 0.082;
    eyeRims.push(eyeY - eyeHeight);
    const eye: THREE.Mesh = mesh(
      "eye." + name,
      white,
      CARTOON_EYE_SPHERE_TEMPLATE.clone(),
    );
    const pupil: THREE.Mesh = mesh(
      "pupil." + name,
      ink,
      CARTOON_PUPIL_SPHERE_TEMPLATE.clone(),
    );
    const brow: THREE.Mesh = mesh("brow." + name, ink);
    let browStroke: THREE.BufferGeometry | undefined;
    const writeEye: ReturnType<typeof prepareCartoonMarkWriter> =
      prepareCartoonMarkWriter(eye, head);
    const writePupil: ReturnType<typeof prepareCartoonMarkWriter> =
      prepareCartoonMarkWriter(pupil, head);
    const writeBrow: ReturnType<typeof prepareCartoonMarkWriter> =
      prepareCartoonMarkWriter(brow, head);
    writers.push(
      (
        actions: ICartoonActions,
        pose: AutoMovieRenderHumanCartoon.IHeadPose | undefined,
      ): void => {
        const aperture: number = Math.max(
          0.025,
          (1 +
            // Keep the eye and pupil at the same maximum drawing scale. At
            // 1.3 the eye radius stays below the resting brow's lower edge.
            0.3 * au(actions, "upperLidRaiser", side) -
            0.5 * au(actions, "cheekRaiser", side) -
            0.65 * au(actions, "lidTightener", side) -
            0.6 * au(actions, "lidDroop", side)) *
            (1 - au(actions, "eyesClosed", side)),
        );
        writeEye([aperture], (): void => {
          copyPositions(eye.geometry, CARTOON_EYE_SPHERE_TEMPLATE);
          eye.position.set(eyeX, eyeY, front);
          eye.scale.set(
            extent.x * 0.135,
            eyeHeight * aperture,
            extent.z * 0.025,
          );
        });

        const gaze: AutoMovieRenderHumanCartoon.IEyeGaze | undefined =
          side === 0 ? pose?.eyes?.left : pose?.eyes?.right;
        const vertical: number = gaze?.vertical ?? 0;
        const horizontal: number = gaze?.horizontal ?? 0;
        writePupil([aperture, vertical, horizontal], (): void => {
          copyPositions(pupil.geometry, CARTOON_PUPIL_SPHERE_TEMPLATE);
          pupil.position.set(
            eyeX + AutoMovieGeometryMath.sin(THREE.MathUtils.degToRad(horizontal)) * extent.x * 0.085,
            eyeY + AutoMovieGeometryMath.sin(THREE.MathUtils.degToRad(vertical)) * extent.y * 0.055 * aperture,
            front + extent.z * 0.028,
          );
          pupil.scale.set(
            extent.x * 0.05,
            extent.y * 0.048 * Math.min(1.3, aperture),
            extent.z * 0.012,
          );
        });

        // Lift by one stroke diameter. Larger excursions on the polygon's
        // tapered forehead shorten the ends against its silhouette.
        const browRadius: number = 0.018;
        const inner: number =
          2 * browRadius * au(actions, "innerBrowRaiser", side) -
          0.12 * au(actions, "browLowerer", side);
        const outer: number =
          2 * browRadius * au(actions, "outerBrowRaiser", side) +
          0.025 * au(actions, "browLowerer", side);
        writeBrow([inner, outer], (): void => {
          const points: THREE.Vector3[] = Array.from(
            { length: 5 },
            (_: unknown, i: number): THREE.Vector3 => {
              const u: number = i / 4;
              return new THREE.Vector3(
                eyeX + sign * extent.x * (-0.14 + 0.285 * u),
                eyeY +
                  extent.y *
                    (0.145 +
                      inner * (1 - u) +
                      outer * u +
                      0.018 * AutoMovieGeometryMath.sin(Math.PI * u)),
                front + extent.z * 0.018,
              );
            },
          );
          browStroke = redraw(
            brow,
            browStroke,
            buildCappedCartoonStroke(points, extent.y * browRadius),
          );
        });
      },
    );
  }

  const nose: THREE.Mesh = mesh(
    "nose",
    noseMaterial,
    new THREE.ConeGeometry(
      extent.x * 0.055,
      extent.z * (head.anchors === undefined ? 0.13 : 0.065),
      4,
    ),
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(
    head.anchors?.nose[0] ?? centreX,
    head.anchors?.nose[1] ?? centreY - extent.y * 0.045,
    front + extent.z * (head.anchors === undefined ? 0.04 : 0.01),
  );

  const mouth: THREE.Mesh = mesh("mouth", ink);
  const mouthY: number = head.anchors?.mouth[1] ?? centreY - extent.y * 0.235;
  const mouthX: number = head.anchors?.mouth[0] ?? centreX;
  let openMouth: THREE.BufferGeometry | undefined;
  let closedMouth: THREE.BufferGeometry | undefined;
  /** Half the width of the drawn lip line. */
  const line: number = extent.y * 0.015;
  // A full smile raises the corners to the resting eyes at most, one line width below them.
  const smileRise: number = Math.max(
    0,
    Math.min(
      extent.y * 0.17,
      ...eyeRims.map((rim: number): number => rim - mouthY - 3 * line),
    ),
  );
  const writeMouth: ReturnType<typeof prepareCartoonMarkWriter> =
    prepareCartoonMarkWriter(mouth, head);
  // A sided centreline carries the corners; opening fills the mouth with ink.
  writers.push(
    (
      actions: ICartoonActions,
      pose: AutoMovieRenderHumanCartoon.IHeadPose | undefined,
    ): void => {
      const jawForward: number = (pose?.jaw?.protrusion ?? 0) / 1000;
      const jawSide: number = (pose?.jaw?.lateralExcursion ?? 0) / 1000;
      const opening: number =
        (pose?.jaw?.opening ?? 0) / 1000 +
        extent.y *
          Math.max(
            ...[0, 1].map(
              (side: number): number =>
                0.22 * au(actions, "jawDrop", side) +
                0.3 * au(actions, "mouthStretch", side) +
                0.09 * au(actions, "lipsPart", side),
            ),
          );
      const halfWidths: number[] = [0, 1].map(
        (side: number): number =>
          extent.x *
          (0.19 +
            0.065 * au(actions, "lipCornerPuller", side) +
            0.07 * au(actions, "lipStretcher", side)),
      );
      const corners: number[] = [0, 1].map(
        (side: number): number =>
          smileRise * au(actions, "lipCornerPuller", side) -
          extent.y * 0.13 * au(actions, "lipCornerDepressor", side),
      );
      const tighten: number = Math.max(
        au(actions, "lipTightener", 0),
        au(actions, "lipTightener", 1),
        au(actions, "lipPressor", 0),
        au(actions, "lipPressor", 1),
      );

      const lip: number = line * (1 - (0.007 / 0.015) * tighten);

      /** Place one mouth point before it is mounted on the front. */
      function mouthPoint(u: number, vertical: number): THREE.Vector3 {
        const side: number = u >= 0 ? 0 : 1;
        return new THREE.Vector3(
          mouthX + u * halfWidths[side]! + jawSide,
          mouthY + corners[side]! * u * u + vertical,
          front + extent.z * 0.028 + jawForward,
        );
      }
      writeMouth(
        [jawForward, jawSide, opening, ...halfWidths, ...corners, tighten],
        (): void => {
          if (opening > 0) {
            // Paired columns preserve the front's central ridge instead of
            // spanning it with an outline-only triangulation that could sink
            // through the head. The lip line around the opening stays as wide
            // as in the closed mouth, so parting lips never thin the mark. The
            // columns run from left to right, so that the strip faces ahead.
            const positions: number[] = [];
            const indices: number[] = [];
            for (let i: number = 0; i <= 16; i++) {
              const u: number = 1 - i / 8;
              const radius: number = Math.sqrt(Math.max(0, 1 - u * u));
              for (const direction of [-1, 1]) {
                const p: THREE.Vector3 = mouthPoint(
                  u,
                  direction * radius * (opening * 0.5 + lip) - opening * 0.25,
                );
                positions.push(p.x, p.y, p.z);
              }
              if (i < 16) {
                const a: number = i * 2;
                if (i !== 0) indices.push(a, a + 1, a + 2);
                if (i !== 15) indices.push(a + 1, a + 3, a + 2);
              }
            }
            openMouth = redraw(
              mouth,
              openMouth,
              closeCartoonMouth(positions, indices, extent.z * 0.012),
            );
          } else
            closedMouth = redraw(
              mouth,
              closedMouth,
              buildCappedCartoonStroke(
                Array.from(
                  { length: 13 },
                  (_: unknown, i: number): THREE.Vector3 =>
                    mouthPoint(i / 6 - 1, 0),
                ),
                lip,
              ),
            );
        },
      );
    },
  );

  const face: IBuildHumanCartoonFaceResult = {
    object,
    unsupported: [],
    place: (
      expression: AutoMovieRenderHumanCartoon.IExpression | undefined,
      pose: AutoMovieRenderHumanCartoon.IHeadPose | undefined,
    ): void => {
      const actions: ICartoonActions = readCartoonActions(expression);
      for (const write of writers) write(actions, pose);
      face.unsupported = actions.unsupported;
    },
    dispose,
  };
  try {
    mountHumanCartoonMark(nose, head);
    face.place(expression, pose);
  } catch (error: unknown) {
    dispose();
    throw error;
  }
  if (!solid) bindCollisionIntangible(object);
  return face;
}
