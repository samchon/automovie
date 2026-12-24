import type {
  IAutoMovieMark,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedRelation,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { isDisplayed } from "../camera-inspection/isDisplayed";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import type { IStagedMarkProps } from "./IStagedMarkProps";

/**
 * Mark the joints, links, contacts and forces of a placed staging.
 *
 * Everything is read from the sample and the relations that hold, in the same way for
 * every rig, so a body without a drawn model has its marks too. The place of a relation
 * is its second or first frame, where that one is rigid in a link or in the world. One
 * between two frames that a rule makes has no place of its own and no mark.
 *
 * An arrow for the greatest force of the picture is a quarter of the picture high at its
 * place, and the others are in proportion, so no scale has to be stated. A force that
 * nobody can tell is a flagged point with what is missing.
 */
export function listStagedMarks({
  motion,
  sample,
  kinds,
  loads,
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
  /** The body that a relation is marked on, with its second frame first. */
  function ownerOf({ a, b }: IAutoMovieStagedRelation): number {
    return bodyOf(b) < 0 ? bodyOf(a) : bodyOf(b);
  }
  /** Where a relation is, in the world of the scene. */
  function standOf(relation: IAutoMovieStagedRelation): number[] | null {
    const place: THREE.Matrix4 | null = placeOf(relation.b) ?? placeOf(relation.a);
    return place && new THREE.Vector3()
      .setFromMatrixPosition(place.premultiply(parentOf(ownerOf(relation))))
      .toArray();
  }
  if (kinds.has("contact"))
    for (const number of sample.relations) {
      const relation: IAutoMovieStagedRelation = motion.relations[number]!;
      const points: number[] | null = standOf(relation);
      if (points)
        marks.push(mark("contact", pathOf(ownerOf(relation)), "contact", 0x00c2a8, { type: "points", points }));
    }
  if (kinds.has("force")) {
    const borne: ReturnType<typeof loads> = loads();
    const full: number = Math.max(
      0,
      ...borne.map((load): number => load?.type === "loaded" ? sizeOf(load.force) : 0),
    );
    for (const [number, load] of borne.entries()) {
      if (!load) continue;
      const relation: IAutoMovieStagedRelation = motion.relations[number]!;
      const body: number = ownerOf(relation);
      if (load.type === "unknown") {
        const points: number[] | null = standOf(relation);
        if (points)
          marks.push({
            ...mark("force", pathOf(body), `force unknown, missing ${load.missing}`, 0xff8c00, { type: "points", points }),
            flagged: true,
          });
        continue;
      }
      const size: number = sizeOf(load.force);
      if (!size) continue;
      const parent: THREE.Matrix4 = parentOf(body);
      const at: THREE.Vector3 = new THREE.Vector3().copy(load.point).applyMatrix4(parent);
      marks.push(mark("force", pathOf(body), `force, longest arrow ${full.toPrecision(3)} N`, 0xff8c00, {
        type: "arrows",
        origins: at.toArray(),
        vectors: new THREE.Vector3()
          .copy(load.force)
          .transformDirection(parent)
          .multiplyScalar((size / full) * (heightAt(at) / 4))
          .toArray(),
      }));
    }
  }
  return marks;
}

const ONE: THREE.Vector3 = new THREE.Vector3(1, 1, 1);

function sizeOf({ x, y, z }: IAutoMovieVector3): number {
  return Math.hypot(x, y, z);
}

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
