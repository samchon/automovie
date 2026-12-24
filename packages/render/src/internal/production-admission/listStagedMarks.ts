import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMark,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedRelation,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import * as THREE from "three";

import { isDisplayed } from "../camera-inspection/isDisplayed";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import type { IStagedMarkProps } from "./IStagedMarkProps";

/**
 * Mark the joints, links, contacts and forces of a placed staging.
 *
 * Everything is read from the sample and from the curves of the relations that hold, in
 * the same way for every rig, so a body without a drawn model has its marks too. The
 * place of a relation is its point of touch, or else its second or first frame, where
 * that one is rigid in a link or in the world. One between two frames that a rule makes
 * and without a point has no place of its own and no mark.
 *
 * An arrow for the greatest force of the play is a quarter of the picture high at its
 * place, and the others are in proportion, so no scale has to be stated.
 */
export function listStagedMarks({
  motion,
  sample,
  kinds,
  full,
  objectOf,
  scene,
  camera,
}: IStagedMarkProps): IAutoMovieMark[] {
  const marks: IAutoMovieMark[] = [];
  const eye: THREE.Matrix4 = camera.matrixWorld.clone().invert();

  function parentOf(body: number): THREE.Matrix4 {
    const parent: THREE.Object3D | null | undefined =
      body < 0 ? null : objectOf(motion.bodies[body]!.id)?.parent;
    if (!parent) return new THREE.Matrix4();
    parent.updateWorldMatrix(true, false);
    return parent.matrixWorld;
  }
  function pathOf(body: number): string {
    if (body < 0) return "world";
    const { id } = motion.bodies[body]!;
    const object: THREE.Object3D | undefined = objectOf(id);
    return object && isDisplayed(scene, object)
      ? readRenderInspectionEntityPath({ root: scene, object })
      : id;
  }
  /** The frame of a relation in the axes of the staging, `null` where no single link carries it. */
  function placeOf(frame: IAutoMovieResolvedFrame): THREE.Matrix4 | null {
    if (frame.type !== "fixed") return null;
    const { body, link, transform }: IAutoMovieResolvedFrameFixed = frame;
    const place: THREE.Matrix4 = new THREE.Matrix4().compose(
      new THREE.Vector3().copy(transform.position),
      new THREE.Quaternion().copy(transform.rotation),
      ONE,
    );
    if (body < 0) return place;
    const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
    if (state.type !== "present") return null;
    return place.premultiply(
      new THREE.Matrix4().compose(
        new THREE.Vector3().fromArray(state.frames, 7 * link),
        new THREE.Quaternion().fromArray(state.frames, 7 * link + 3),
        ONE,
      ),
    );
  }
  function read(curve: number): THREE.Vector3 {
    const values: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      motion.curves[curve]!,
      sample.second,
      sample.side,
      values,
    );
    return new THREE.Vector3().fromArray(values);
  }
  /** How high the picture is at a place, in metres. */
  function heightAt(place: THREE.Vector3): number {
    return isPerspectiveCamera(camera)
      ? 2 *
          Math.abs(place.clone().applyMatrix4(eye).z) *
          Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2))
      : (camera.top - camera.bottom) / camera.zoom;
  }

  if (kinds.has("joint") || kinds.has("bone"))
    for (const [i, { rig }] of motion.bodies.entries()) {
      const state: IAutoMovieStagedSampleBody = sample.bodies[i]!;
      if (state.type !== "present" || rig.links.length < 2) continue;
      const parent: THREE.Matrix4 = parentOf(i);
      const stands: readonly THREE.Vector3[] = rig.links.map((_, link) =>
        new THREE.Vector3()
          .fromArray(state.frames, 7 * link)
          .applyMatrix4(parent),
      );
      const path: string = pathOf(i);
      if (kinds.has("joint"))
        marks.push(mark("joint", path, "joint", 0xffcc00, {
          type: "points",
          points: stands.slice(1).flatMap((at) => at.toArray()),
        }));
      if (kinds.has("bone"))
        marks.push(mark("bone", path, "bone", 0xffffff, {
          type: "segments",
          points: rig.links.slice(1).flatMap(({ parent: from }, link) =>
            [...stands[from]!.toArray(), ...stands[link + 1]!.toArray()]),
        }));
    }
  if (kinds.has("contact") || kinds.has("force"))
    for (const number of sample.relations) {
      const { a, b, point, force }: IAutoMovieStagedRelation = motion.relations[number]!;
      const first: THREE.Matrix4 | null = placeOf(a);
      const local: THREE.Vector3 | null = point >= 0
        ? read(point)
        : ((matrix) => matrix && new THREE.Vector3().setFromMatrixPosition(matrix))(placeOf(b) ?? first);
      if (!local) continue;
      const body: number = bodyOf(b) < 0 ? bodyOf(a) : bodyOf(b);
      const parent: THREE.Matrix4 = parentOf(body);
      const at: THREE.Vector3 = local.applyMatrix4(parent);
      const path: string = pathOf(body);
      if (kinds.has("contact"))
        marks.push(mark("contact", path, "contact", 0x00c2a8, {
          type: "points",
          points: at.toArray(),
        }));
      if (!kinds.has("force") || force < 0 || !first || !full) continue;
      const pull: THREE.Vector3 = read(force);
      const length: number = (pull.length() / full) * (heightAt(at) / 4);
      if (length)
        marks.push(mark("force", path, `force, longest arrow ${full.toPrecision(3)} N`, 0xff8c00, {
          type: "arrows",
          origins: at.toArray(),
          vectors: pull
            .transformDirection(first)
            .transformDirection(parent)
            .multiplyScalar(length)
            .toArray(),
        }));
    }
  return marks;
}

const ONE: THREE.Vector3 = new THREE.Vector3(1, 1, 1);

/** The body that a frame belongs to, -1 for the world. */
function bodyOf(frame: IAutoMovieResolvedFrame): number {
  return frame.type === "derived"
    ? (frame.of.map(bodyOf).find((body): boolean => body >= 0) ?? -1)
    : frame.body;
}

function mark(
  kind: string,
  path: string,
  label: string,
  color: number,
  shape: IAutoMovieMark.IShape,
): IAutoMovieMark {
  return { kind, path: `${path}/${kind}`, label, color, shape, flagged: false, anchor: null };
}
