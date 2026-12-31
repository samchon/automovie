import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMark,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedLoad,
  IAutoMovieStagedRelation,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import * as THREE from "three";

import { isDisplayed } from "../camera-inspection/isDisplayed";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { frameOfLink } from "../surface-marks/frameOfLink";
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
  report,
}: IStagedMarkProps): IAutoMovieMark[] {
  const marks: IAutoMovieMark[] = [];
  const bindings = new Map<number, IBinding>();
  const frontiers = new Map<THREE.Object3D, ReadonlyMap<string, readonly THREE.Object3D[]>>();

  function bindingOf(body: number): IBinding {
    const known: IBinding | undefined = bindings.get(body);
    if (known) return known;
    const id: string = body < 0 ? "world" : motion.bodies[body]!.id;
    const object: THREE.Object3D | undefined = body < 0
      ? undefined
      : objectOf(id);
    object?.parent?.updateWorldMatrix(true, false);
    const binding: IBinding = {
      parent: object?.parent?.matrixWorld ?? new THREE.Matrix4(),
      path: object && isDisplayed(scene, object)
        ? readRenderInspectionEntityPath({ root: scene, object, frontiers })
        : id,
    };
    bindings.set(body, binding);
    return binding;
  }
  /** The frame of a relation in the axes of the staging, `null` where no single link carries it. */
  function placeOf(at: IAutoMovieResolvedFrame): THREE.Matrix4 | null {
    if (at.type !== "fixed") return null;
    const { body, link, transform }: IAutoMovieResolvedFrameFixed = at;
    const place: THREE.Matrix4 = new THREE.Matrix4().compose(
      new THREE.Vector3().copy(transform.position),
      new THREE.Quaternion().copy(transform.rotation),
      new THREE.Vector3(1, 1, 1),
    );
    if (body < 0) return place;
    const frame: THREE.Matrix4 | null = frameOfLink(sample, body, link);
    return frame && place.premultiply(frame);
  }
  if (kinds.has("joint") || kinds.has("bone"))
    for (const [i, { rig }] of motion.bodies.entries()) {
      const state: IAutoMovieStagedSampleBody = sample.bodies[i]!;
      if (state.type !== "present" || rig.links.length < 2) continue;
      const { parent, path } = bindingOf(i);
      const stands: readonly THREE.Vector3[] = rig.links.map((_, link) =>
        new THREE.Vector3()
          .fromArray(state.frames, 7 * link)
          .applyMatrix4(parent),
      );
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
  function ownerOf({ a, b }: IAutoMovieStagedRelation): IBinding {
    const body: number = bodyOf(b);
    return bindingOf(body < 0 ? bodyOf(a) : body);
  }
  /** Where a relation is, in the world of the scene. */
  function standOf(
    relation: IAutoMovieStagedRelation,
    parent: THREE.Matrix4,
  ): number[] | null {
    const place: THREE.Matrix4 | null = placeOf(relation.b) ??
      placeOf(relation.a);
    return place && new THREE.Vector3()
      .setFromMatrixPosition(place.premultiply(parent))
      .toArray();
  }
  if (kinds.has("contact"))
    for (const number of sample.relations) {
      const relation: IAutoMovieStagedRelation = motion.relations[number]!;
      const { parent, path } = ownerOf(relation);
      const points: number[] | null = standOf(relation, parent);
      if (points)
        marks.push(mark("contact", path, "contact", 0x00c2a8, { type: "points", points }));
    }
  if (kinds.has("force")) {
    const borne: ReturnType<typeof loads> = loads();
    const count: number = motion.relations.length;
    if (!borne) {
      if (count) report?.({
        domain: "constraint", severity: "error", kind: "missing", path: "$.loads",
        value: borne, expected: "One load slot per staged relation.",
        reason: "The picture requests forces without a load source.",
        fix: "Read the staging loads at the sample's second and side.",
      });
      return marks;
    }
    if (borne.length !== count) report?.({
      domain: "constraint", severity: "error", kind: "range", path: "$.loads.length",
      value: borne.length, expected: String(count),
      reason: "Load indices must correspond to the compiled motion's relation indices.",
      fix: "Pass all slots of this motion, including null slots.",
    });
    const active = new Set(sample.relations);
    const selected: [number, IAutoMovieStagedLoad, number][] = [];
    let full: number = 0;
    const end: number = Math.min(count, borne.length);
    for (let i: number = 0; i < end; ++i) {
      const load: IAutoMovieStagedLoad | null | undefined = borne[i];
      if (load === null) continue;
      if (load === undefined || !active.has(i)) {
        report?.({
          domain: "constraint",
          severity: "error",
          path: `$.loads[${i}]`,
          value: load,
          kind: load === undefined ? "missing" : "temporal",
          expected: "A load for an active relation or null.",
          reason: load === undefined
            ? "The load slot is empty."
            : "The relation is inactive in this sample.",
          fix: "Keep null entries and use the sample's second and side for loads.",
        });
        continue;
      }
      let size: number = 0;
      if (load.type === "loaded") {
        const { x, y, z } = load.force;
        size = AutoMovieGeometryMath.hypot(x, y, z);
        if (size === 0) continue;
        // The length can overflow binary64 even when each component fits.
        if (size === Infinity) {
          report?.({
            domain: "constraint",
            severity: "error",
            kind: "range",
            path: `$.loads[${i}].force`,
            value: load.force,
            expected: "A representable force magnitude in newtons.",
            reason: "This force cannot set a finite arrow scale.",
            fix: "Check force components and units at the load source.",
          });
          continue;
        }
        full = Math.max(full, size);
      }
      selected.push([i, load, size]);
    }
    // Clip height runs from -1 to 1. The projection's vertical scale includes
    // zoom and crop. Perspective also divides by the depth in camera metres.
    const perspective: boolean = isPerspectiveCamera(camera);
    if (full && perspective) camera.updateWorldMatrix(true, false);
    const height: number = 2 / Math.abs(camera.projectionMatrix.elements[5]);
    let label: string | undefined;
    for (const [index, load, size] of selected) {
      const relation: IAutoMovieStagedRelation = motion.relations[index]!;
      const { path, parent } = ownerOf(relation);
      if (load.type === "unknown") {
        const points: number[] | null = standOf(relation, parent);
        if (points)
          marks.push({
            ...mark("force", path, `force unknown, missing ${load.missing}`, 0xff8c00, { type: "points", points }),
            flagged: true,
          });
        continue;
      }
      const at: THREE.Vector3 = new THREE.Vector3().copy(load.point).applyMatrix4(
        parent,
      );
      const depth: number = perspective
        ? Math.abs(at.clone().applyMatrix4(camera.matrixWorldInverse).z)
        : 1;
      const { x, y, z } = load.force;
      label ??= `force, longest arrow ${full.toPrecision(3)} N`;
      marks.push(mark("force", path, label, 0xff8c00, {
        type: "arrows",
        origins: at.toArray(),
        // Scale first so transforming a direction never squares raw newtons.
        vectors: new THREE.Vector3(x / size, y / size, z / size)
          .transformDirection(parent)
          .multiplyScalar((size / full) * (height * depth / 4))
          .toArray(),
      }));
    }
  }
  return marks;
}

interface IBinding {
  readonly parent: THREE.Matrix4;
  readonly path: string;
}

/** The body that a frame belongs to, -1 for the world. */
function bodyOf(frame: IAutoMovieResolvedFrame): number {
  if (frame.type !== "derived") return frame.body;
  for (const input of frame.of) {
    const body: number = bodyOf(input);
    if (body >= 0) return body;
  }
  return -1;
}

function mark(
  kind: string,
  path: string,
  label: string,
  color: number,
  shape: IAutoMovieMark.IShape,
): IAutoMovieMark {
  return {
    kind,
    path: `${path}/${kind}`,
    label,
    color,
    shape,
    flagged: false,
    anchor: null,
  };
}
