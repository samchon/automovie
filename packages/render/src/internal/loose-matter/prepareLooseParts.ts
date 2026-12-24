import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLoose,
  IAutoMovieStagedLoose,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { bindCollisionCapsules } from "../collision-inspection/bindCollisionCapsules";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { createUnstatedMaterial } from "../material-textures/createUnstatedMaterial";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { isMesh } from "../three-kinds/isMesh";
import type { ILooseParts } from "./ILooseParts";
import type { ILooseSurface } from "./ILooseSurface";
import type { IPaint } from "./IPaint";
import { cutPaint } from "./cutPaint";
import { looseCord } from "./looseCord";
import { looseSheet } from "./looseSheet";
import { looseVolume } from "./looseVolume";
import { readPaint } from "./readPaint";

/**
 * Draw the loose parts of a body, its cloths, cords and soft volumes, by the points of
 * each sample.
 *
 * The matter itself is drawn: a sheet in its thickness, a cord in its radius, a volume
 * by its surface, all by the cells of the sample, so a cut opens where it runs. The part
 * of the model with the same id gives the material, the texture coordinates and the
 * colours, and is hidden while the points are drawn. A sample without points shows the
 * part of the model again.
 *
 * A loose part that no part of the model shows is drawn plain, with the fault
 * `loose-unpainted`.
 *
 * @param root Where the root link stands in the object of the model at rest.
 * @param own Takes what is made here and has to be released with the model.
 */
export function prepareLooseParts(
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  rig: IAutoMovieResolvedRig,
  root: THREE.Matrix4,
  own: (resource: IOwnedResource) => void = (): void => undefined,
): ILooseParts {
  // A model that is bound again shows its older matter no more.
  for (const child of [...object.children]) if (
    isMesh(child) &&
    child.userData[MADE] === true
  ) {
    child.removeFromParent();
    child.geometry.dispose();
  }
  const drawn: readonly (IDrawn | null)[] = (rig.rig.loose ?? []).map(
    (loose): IDrawn | null =>
      loose.type === "joints"
        ? null
        : prepareMatter(loose, { object, parts }, root, own),
  );
  return {
    learn: (blocks): void => {
      for (const [number, part] of drawn.entries())
        part?.learn(blocks.filter((
        block,
      ): boolean => block.part === number));
    },
    write: ({ loose, cells }): void => {
      if (drawn.every((part): boolean => part === null)) return;
      if (object.matrixAutoUpdate) object.updateMatrix();
      const toBody: THREE.Matrix4 = object.matrix.clone().invert();
      for (const [number, part] of drawn.entries())
        part?.write(loose[number], cells[number] ?? null, toBody);
    },
  };
}

/** A loose part that is made of points. */
type Matter = Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>;

/** The mark on a mesh that shows loose matter. */
const MADE: string = "automovieLooseMatter";

/** What names the factor on the radius of a cord among the paint of its points. */
const RADIUS: string = "#radius";

/** The mark on a mesh of the model that its loose matter hides now. */
const HIDDEN: string = "automovieLooseHidden";

interface IDrawn {
  readonly learn: (blocks: readonly IAutoMovieStagedLoose[]) => void;
  readonly write: (
    points: Float32Array | undefined,
    cells: Uint32Array | null,
    toBody: THREE.Matrix4,
  ) => void;
}

function prepareMatter(
  loose: Matter,
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  root: THREE.Matrix4,
  own: (resource: IOwnedResource) => void,
): IDrawn {
  // The compiler calls a loose part like the part of its model, with an ending where the name was taken.
  const id: string = loose.id.replace(/#loose$/, "");
  const shown: readonly THREE.Mesh[] = meshesOf(
    parts.get(loose.id) ?? parts.get(id),
    new Set(parts.values()),
  );
  const visible: ReadonlyMap<THREE.Mesh, boolean> = new Map(shown.map((
    mesh,
  ): readonly [THREE.Mesh, boolean] => {
    // One that is hidden for its matter now was shown before that.
    const before: boolean = mesh.visible || mesh.userData[HIDDEN] === true;
    delete mesh.userData[HIDDEN];
    mesh.visible = before;
    return [mesh, before];
  }));
  const [model] = shown;
  const rest: Float32Array = moved(loose.rest, root);
  // A cord has texture coordinates of its own, and takes only its radius from its points.
  const radii: Float64Array | undefined = loose.type === "cord"
    ? loose.varies?.radius
    : undefined;
  const thick: readonly IPaint[] = radii
    ? [{ name: RADIUS, size: 1, sides: [Float32Array.from(radii)] }]
    : [];
  const whole: ILooseSurface = surfaceOf(loose, null, rest, thick);
  const paint: readonly IPaint[] = loose.type === "cord"
    ? thick
    : model
    ? readPaint(model, relative(object, model), whole, rest)
    : [];
  /** The paint of each set of cells that a motion makes. */
  const known: Map<Uint32Array | null, readonly IPaint[]> = new Map([
    [null, paint],
  ]);

  const mesh: THREE.Mesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    materialOf(model) ?? plainMaterial(id, own),
  );
  mesh.name = `${id}#loose`;
  mesh.userData[MADE] = true;
  mesh.visible = false;
  own({ dispose: (): void => mesh.geometry.dispose() });
  object.add(mesh);

  let surface: ILooseSurface = whole;
  /** The cells and the number of points that the geometry is made for. */
  let made: Uint32Array | null = null;
  let count: number = -1;
  function build(cells: Uint32Array | null, points: Float32Array): void {
    made = cells;
    count = points.length / 3;
    const dressed: readonly IPaint[] = known.get(cells) ?? paint;
    surface =
      cells === null && count === rest.length / 3 ? whole : surfaceOf(loose, cells, points, dressed);
    clearDrawFaults(mesh, "loose-cut-unknown");
    if (dressed.length && !known.has(cells)) setDrawFault(mesh, {
      code: "loose-cut-unknown",
      category: "warning",
      message: `The loose part "${loose.id}" was cut, and its motion was not prepared, so nobody knows where its new points come from. Its texture and its thickness are wrong there.`,
    });

    mesh.geometry.dispose();
    const geometry: THREE.BufferGeometry = mesh.geometry =
      new THREE.BufferGeometry();
    const vertices: number = surface.points.length;
    geometry.setIndex([...surface.triangles]);
    for (const name of ["position", "normal"]) {
      const attribute: THREE.BufferAttribute = new THREE.BufferAttribute(
        new Float32Array(3 * vertices),
        3,
      );
      attribute.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
    }
    if (surface.coordinates) {
      const names: readonly string[] = Object.keys(model?.geometry.attributes ?? {}).filter(
        (name): boolean => /^uv\d*$/.test(name),
      );
      for (const name of new Set(["uv", ...names]))
        geometry.setAttribute(name, new THREE.BufferAttribute(surface.coordinates, 2));
      return;
    }
    for (const { name, size, sides } of dressed) {
      const values: Float32Array = new Float32Array(size * vertices);
      const last: number = sides[0]!.length / size - 1;
      for (const [vertex, point] of surface.points.entries()) {
        const from: number = Math.min(point, last);
        values.set(
          sides[surface.sides[vertex]!]!.subarray(
            size * from,
            size * (from + 1),
          ),
          size * vertex,
        );
      }
      geometry.setAttribute(name, new THREE.BufferAttribute(values, size));
    }
  }
  return {
    learn: (blocks): void => {
      let cells: Uint32Array | null = null;
      let last: readonly IPaint[] = paint;
      for (
        const block of
        [...blocks].sort((a, b): number => a.interval.start - b.interval.start)
      ) {
        cells = block.cells ?? cells;
        if (block.from) last = cutPaint(last, block.from);
        known.set(cells, last);
      }
      // What is drawn now is dressed again by what is known now.
      count = -1;
    },
    write: (points, cells, toBody): void => {
      const isDrawn: boolean = points !== undefined && points.length > 0;
      mesh.visible = isDrawn;
      for (const [part, before] of visible) {
        part.visible = before && !isDrawn;
        part.userData[HIDDEN] = isDrawn && before;
      }
      if (!points || !isDrawn) return;
      if (model) {
        mesh.castShadow = model.castShadow;
        mesh.receiveShadow = model.receiveShadow;
        mesh.renderOrder = model.renderOrder;
        mesh.layers.mask = model.layers.mask;
        mesh.material = materialOf(model)!;
      } else {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      const here: Float32Array = moved(points, toBody);
      if (made !== cells || count !== here.length / 3) build(cells, here);
      const { position, normal }: THREE.NormalBufferAttributes = mesh.geometry.attributes;
      surface.place(here, position!.array as Float32Array, normal!.array as Float32Array);
      if (loose.type === "cord")
        bindCollisionCapsules(mesh, {
          points: here,
          segments: cells ?? cordSegments(loose, here.length / 3),
          radius: Array.from({ length: here.length / 3 }, (_, point): number =>
            loose.radius * cordFactor(known.get(cells) ?? paint, point),
          ),
        });
      position!.needsUpdate = true;
      normal!.needsUpdate = true;
      mesh.geometry.boundingBox = null;
      mesh.geometry.computeBoundingSphere();
    },
  };
}

/** The surface around the matter by some cells, or by those of its rig. */
function surfaceOf(
  loose: Matter,
  cells: Uint32Array | null,
  places: Float32Array,
  dressed: readonly IPaint[],
): ILooseSurface {
  if (loose.type === "sheet")
    return looseSheet(cells ?? loose.triangles, loose.thickness, places.length / 3);
  if (loose.type === "volume")
    return looseVolume(cells ?? loose.tetrahedra, places);
  const { radius }: typeof loose = loose;
  return looseCord(
    cells ?? cordSegments(loose, places.length / 3),
    (point): number => radius * cordFactor(dressed, point),
    places,
  );
}

/** The pieces of a whole cord, as two point numbers each. */
function cordSegments(
  { closed }: Extract<Matter, { readonly type: "cord" }>,
  count: number,
): readonly number[] {
  return [
    ...Array.from({ length: count - 1 }, (_, i): readonly number[] => [i, i + 1]).flat(),
    ...(closed ? [count - 1, 0] : []),
  ];
}

/** The factor on the radius of a cord at a point. */
function cordFactor(dressed: readonly IPaint[], point: number): number {
  return dressed.find(({ name }): boolean => name === RADIUS)?.sides[0]?.[point] ?? 1;
}

/** The meshes of a part without those of the parts below it. */
function meshesOf(
  part: THREE.Object3D | undefined,
  parts: ReadonlySet<THREE.Object3D>,
): readonly THREE.Mesh[] {
  if (!part) return [];
  return [
    ...(isMesh(part) ? [part] : []),
    ...part.children.filter((child): boolean => !parts.has(child)).flatMap((
      child,
    ): readonly THREE.Mesh[] => meshesOf(child, parts)),
  ];
}

function materialOf(mesh: THREE.Mesh | undefined): THREE.Material | undefined {
  return Array.isArray(mesh?.material) ? mesh.material[0] : mesh?.material;
}

/** The default of matter that no part of the model shows. */
function plainMaterial(
  id: string,
  own: (resource: IOwnedResource) => void,
): THREE.Material {
  const material: THREE.Material =
    createUnstatedMaterial(`The loose part "${id}", which no part of the model shows,`);
  own(material);
  return material;
}

/** What turns the axes of a mesh into those of the object of its model. */
function relative(object: THREE.Object3D, mesh: THREE.Object3D): THREE.Matrix4 {
  object.updateWorldMatrix(true, true);
  return object.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
}

/** Points in other axes. */
function moved(points: ArrayLike<number>, by: THREE.Matrix4): Float32Array {
  const out: Float32Array = new Float32Array(points.length);
  const at: THREE.Vector3 = new THREE.Vector3();
  for (let first: number = 0; first < points.length; first += 3)
    at.fromArray(points, first).applyMatrix4(by).toArray(out, first);
  return out;
}
