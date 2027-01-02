import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentWearer,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieSoftBounds,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { upperHalf } from "../clearance/upperHalf";
import { bounds } from "./bounds";
import { branchClearance } from "./branchClearance";
import { carriedPanelFabrics } from "./carriedPanelFabrics";
import { garmentBranchMargins } from "./garmentBranchMargins";
import { garmentStretchAdmitted } from "./garmentStretchAdmitted";
import { garmentSurfaceBinding } from "./garmentSurfaceBinding";
import { dressingFinding } from "./dressingFinding";
import { createCoverageReader } from "./createCoverageReader";
import { readRigidMotion } from "./readRigidMotion";
import { requiresGarmentDrape } from "./requiresGarmentDrape";
import { separated } from "./separated";
import { upperMidpoint } from "./upperMidpoint";

/**
 * Map draw corners to sewn particles before changes of stance. A particle
 * on a seam belongs to each incident placement. Joining skin copies changes
 * the corner indices, preserving the triangle ordinals supplied by the rings.
 */
function carryingFaces(
  wearer: IAutoMovieModelProducts["wearer"],
  cut: IAutoMovieModelProducts.ILayer["cut"],
): IAutoMovieGarmentSolver.ICarried["carriers"] {
  if (!Object.values(cut.placements).some(({ around }) => around !== undefined)) return undefined;
  const groups = new Map<string, { particles: Set<number>; faces: readonly number[] }>();
  const unrestricted = new Set<string>();
  const { panels, particles } = cut.topology!;
  for (let row = 0; row < panels.length; ++row) {
    const name = cut.placements[panels[row]!]?.around;
    if (name === undefined || unrestricted.has(name)) continue;
    let group = groups.get(name);
    if (!group) {
      const ring = wearer.rings && Object.hasOwn(wearer.rings, name) ? wearer.rings[name] : undefined;
      const faces = ring ? ring.faces : [];
      if (faces === undefined) {
        unrestricted.add(name);
        continue;
      }
      groups.set(name, group = { particles: new Set(), faces: [...faces] });
    }
    group.particles.add(particles[row]!);
  }
  if (groups.size === 0) return undefined;
  return Array.from(groups.values(), ({ particles, faces }) => ({
    particles: [...particles], faces,
  }));
}

/**
 * Bind each supported patch once. The skin carries a sewn garment into a pose,
 * and there the solver settles it on the skin and on those beneath it. Preserve
 * physical solver coordinates for extension, separation, contact and coverage
 * verdicts, and also gate the requested binary32 draw buffers independently.
 * On request a solver also measures how each garment lies on the skin and on
 * those beneath it.
 *
 * A layer that cannot be drawn is left out by itself, and a region that no layer covers
 * keeps none from being bound. Both are told beside the fit.
 *
 * @param declarations The declared layers, of which some may not be placed.
 * @param solver Without one, a sewn garment is drawn only on a skin that moves as one piece.
 */
export function createDressingFit(
  wearer: IAutoMovieModelProducts["wearer"],
  declarations: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
  placed: IAutoMovieModelProducts["layers"],
  coverage: IAutoMovieDressing["coverage"],
  vertices?: readonly number[],
  covered?: (triangle: number, layer: string) => void,
  solver?: IAutoMovieGarmentSolver,
): IAutoMovieResult<
  IAutoMovieGarmentStretchFit,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieGarmentStretchFit
> {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const layers: IAutoMovieGarmentStretchFit.ILayer[] = [];
  const worn: {
    readonly declared: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>;
    readonly cut: IAutoMovieModelProducts.ILayer["cut"];
    readonly origin: IAutoMovieModelProducts.ILayer["origin"];
  }[] = [];
  // Placement can omit a rejected layer. Retain the first declared
  // ordinal for each identity, even on an incomplete dressing.
  const byName = new Map<string, number>();
  if (placed.length)
    for (let i = 0; i < declarations.length; ++i) {
      const id = declarations[i]!.id;
      if (!byName.has(id)) byName.set(id, i);
    }
  for (const layer of placed) {
    const index = byName.get(layer.id)!;
    const declared = declarations[index]!;
    const color: string | undefined = declared.color;
    const { positions, indices } = layer.surface.mesh;
    if (!color || !indices) {
      errors.push(
        dressingFinding(
          "human.fit",
          "reference",
          ["layers", index, color ? "garment" : "color"],
          "an indexed garment with an opaque colour",
          "The draw layer is incomplete.",
        ),
      );
      continue;
    }
    worn.push({ declared, cut: layer.cut, origin: layer.origin });
    layers.push({
      name: layer.id,
      color: AutoMovieGeometryMath.srgbHexToLinearColor(color),
      positions: Float64Array.from(positions),
      indices: [...indices],
    });
  }
  for (const [index, region] of coverage?.regions.entries() ?? []) {
    const present: boolean = layers.some(({ name }): boolean =>
      region.by.includes(name),
    );
    if (!present) errors.push(dressingFinding("human.fit", "reference", ["coverage", "regions", index],
      "a garment assigned to this region", `${region.name}: No layer covers the requested region.`, region.name));
  }
  const rest: Float64Array = Float64Array.from(wearer.positions);
  const original = Uint32Array.from(wearer.indices);
  const neutral: IAutoMovieModelProducts["wearer"] = {
    positions: rest,
    indices: original,
    joints: structuredClone(wearer.joints),
    ...(wearer.physicalVertices && { physicalVertices: structuredClone(wearer.physicalVertices) }),
  };
  const selected: Set<number> | undefined = vertices && new Set(vertices);
  const requirements: IAutoMovieDressing["coverage"] = structuredClone(
    coverage,
  );
  const topology: IAutoMovieGarmentStretchFit.ILayer[] = structuredClone(
    layers,
  );
  const charts = topology.map(({ positions }) => positions);
  const limits = worn.map(({ declared: layer, cut, origin }) => ({
    origin: { ...origin },
    clearance: layer.clearance,
    stretch: layer.stretch,
    thickness: AutoMovieGeometryGarment.measureThickness(
      cut.topology!,
      cut.pattern,
      layer.fabric.thickness,
    ),
    fabric: structuredClone(layer.fabric),
    material: carriedPanelFabrics(cut.pattern, cut.topology!),
    sewn: requiresGarmentDrape(cut, cut.topology!),
    carriers: carryingFaces(wearer, cut),
    flat: structuredClone(cut.topology!),
    held: AutoMovieGeometryGarment.heldParticles(cut, cut.topology!).map(
      ({ particle }) => particle,
    ),
    fastened: new Set(layer.fastened),
  }));
  const indices = limits.map(({ flat }) =>
    flat.indices.map((row) => flat.particles[row]!),
  );
  // A neutral read needs no deformation map. On the first deformation share
  // the skin hierarchy among all sewn layers, keeping the flat patch law
  // for a single rigid chart. The cloth follows all of the skin: `vertices`
  // only names what a tape reads, and sleeves lie beyond it.
  let carrier: ReturnType<IAutoMovieGarmentSolver["prepareCarrying"]> | undefined;
  let shared: Uint32Array | undefined;
  let copies: number[] | undefined;
  let joined: Uint32Array | undefined;
  const bindingErrors: string[][] = [];
  const bindingWarnings: string[][] = [];
  /** Writes a layer's physical binary64 coordinates for a posed skin over the layers beneath it. */
  type Binding = (
    skin: ArrayLike<number>, output: Float64Array, under: readonly Float64Array[],
    report: (face: number) => void, pierced: (
      face: number,
      other: number,
    ) => void,
    unresolved: (movement: number, tolerance: number) => void,
  ) => Float64Array | boolean;
  const bindings: (Binding | undefined)[] = [];
  let ready = false;
  function bind(
    index: number, resting: Float64Array[], work?: IAutoMovieWorkObserver,
    reserve?: (bytes: number) => void,
  ): Binding | undefined {
    if (index in bindings) return bindings[index];
    const chart = charts[index]!;
    if (!limits[index]!.sewn) {
      work?.debit("operations");
      bindings[index] = garmentSurfaceBinding(neutral, chart);
      return bindings[index];
    }
    if (!solver) {
      bindingErrors[index] =
        ["A sewn garment needs a solver to follow a skin that bends."];
      return undefined;
    }
    if (!carrier) {
      work?.debit("operations");
      carrier = solver.prepareCarrying(joinedSkin());
    }
    if (!carrier.success) {
      bindingErrors[index] = carrier.errors.map(({ reason }) => reason);
      return undefined;
    }
    const {
      clearance, thickness, stretch, fabric, material, carriers, fastened, held,
      flat: { flat, particles, panels, indices: corners, closures = [], overlays = [] },
    } = limits[index]!;
    work?.debit("operations");
    const bound = carrier.value.bind({
      positions: gather(resting, index, work, reserve), indices: indices[index]!, clearance, thickness, fabric,
      ...material,
      flat: corners.map((row) => flat[row]!),
      charts: Array.from({ length: corners.length / 3 }, (_, face) => panels[corners[3 * face]!]!),
      stretch,
      held,
      ...(carriers && { carriers }),
      ties: [
        ...closures.filter(({ id }) => fastened.has(id)).map((
          { left, right },
        ) => [particles[left]!, particles[right]!] as const),
        ...overlays.flatMap(({ above, below }) => above.map((row, i) => [particles[row]!, particles[below[i]!]!] as const)),
      ],
      under: limits.slice(0, index).map((lower, i) => ({
        positions: gather(resting, i, work, reserve), indices: indices[i]!,
        incidence: "indices" as const,
        thickness: lower.thickness,
        clearance: AutoMovieGeometryMath.midpoint(lower.thickness.base, thickness.base),
      })),
    });
    // A sheet can fall back to its mesh directions and still carry the layer.
    // Keep its findings for every use of that binding, replacing them on retry.
    bindingErrors[index] = bound.success ? [] : bound.errors.map(({ reason }) => reason);
    bindingWarnings[index] = bound.warnings?.map(({ reason }) => reason) ?? [];
    const settle = bound.value;
    if (settle === null) return undefined;
    const apply: Binding = (skin, output, under, report, pierced, unresolved) => {
      const settled: Float64Array = settle(skin, under, report, pierced, unresolved);
      for (const [row, id] of particles.entries())
        for (let axis: number = 0; axis < 3; ++axis)
          output[3 * row + axis] = settled[3 * id + axis]!;
      return settled;
    };
    bindings[index] = apply;
    return apply;
  }
  /** Resolve seam labels once, even if the first reader only measures the rest pose. */
  function joinedSkin(
    positions: ArrayLike<number> = rest,
  ): IAutoMovieGarmentSolver.ISurface {
    if (!joined) {
      shared = AutoMovieGeometryGarment.garmentWearerRows(neutral);
      copies = [];
      if (shared)
        for (let row: number = 0; row < shared.length; ++row)
          if (shared[row] !== row) copies.push(row);
      joined = shared ? original.map((row) => shared![row]!) : original;
    }
    return { positions, indices: joined, incidence: "indices" };
  }
  /** Every outer layer reads the same neutral particles before any layer moves. */
  function gather(
    resting: Float64Array[], index: number, work?: IAutoMovieWorkObserver,
    reserve?: (bytes: number) => void,
  ): Float64Array {
    if (resting[index]) return resting[index];
    const rows = charts[index]!;
    const { masses, particles } = limits[index]!.flat;
    reserve?.(3 * masses.length * 8);
    work?.debit("operations", 3 * particles.length);
    work?.debit("traversed", 3 * particles.length * 16);
    const places = new Float64Array(3 * masses.length);
    for (const [row, id] of particles.entries())
      for (let axis = 0; axis < 3; ++axis)
        places[3 * id + axis] = rows[3 * row + axis]!;
    resting[index] = places;
    return places;
  }
  const measureCoverage = requirements
    ? createCoverageReader(neutral, topology, requirements, selected, charts)
    : undefined;
  const obstacles = wearer.obstacles?.length && charts.length
    ? structuredClone(wearer.obstacles)
    : undefined;
  const faces = obstacles && topology.map(({ indices }) => [...indices]);
  const margins = obstacles &&
    limits.map(({ clearance, thickness }) => garmentBranchMargins(clearance, thickness));
  interface IChecked {
    report: IAutoMovieGarmentStretchFit.IReport;
    descriptions?: string[];
    boxes: readonly IAutoMovieSoftBounds[];
    physicalBoxes: readonly IAutoMovieSoftBounds[];
    exactDraws: readonly boolean[];
    physicalPoses?: (Float64Array | undefined)[];
    physical?: readonly Float64Array[];
    cleared?: readonly number[][];
  }
  let neutralReport: IChecked | undefined;
  // Keep only the last deformed pose in addition to the immutable rest.
  // Draw buffers belong to the caller, so neither their contents nor the
  // identity of a mutable skin array is evidence of an unchanged pose.
  let posed: IChecked & {
    skin: Float64Array;
    draw: Float32Array[];
  } | undefined;
  function update(
    skin: ArrayLike<number>, buffers: readonly Float32Array[], touching?: boolean,
    positions?: ReadonlyMap<string, ArrayLike<number>>,
    work?: IAutoMovieWorkObserver,
    descriptions?: string[],
  ): IAutoMovieGarmentStretchFit.IReport {
    if (!work) return read(skin, buffers, touching, positions, descriptions);
    const releases: (() => void)[] = [];
    try {
      return read(skin, buffers, touching, positions, descriptions, work, releases);
    } finally {
      for (let i = releases.length - 1; i >= 0; --i) releases[i]!();
    }
  }

  function read(
    skin: ArrayLike<number>, buffers: readonly Float32Array[], touching?: boolean,
    positions?: ReadonlyMap<string, ArrayLike<number>>,
    descriptions?: string[], work?: IAutoMovieWorkObserver, releases?: (() => void)[],
  ): IAutoMovieGarmentStretchFit.IReport {
    function reserve(bytes: number): void {
      if (work) releases!.push(work.reserve(bytes));
    }
    function charge(count: number, bytes: number): void {
      if (!work) return;
      work.debit("operations", count);
      work.debit("traversed", bytes);
    }
    const width = skin instanceof Float32Array ? 4 : 8;
    if (descriptions) descriptions.length = 0;
    const findings: string[] = [];
    const warnings: string[] = [];
    /** Give up on this pose, with what was found before. */
    function refuse(
      ...reasons: readonly string[]
    ): IAutoMovieGarmentStretchFit.IReport {
      return {
        success: false,
        regions: [],
        findings: [...findings, ...reasons],
        ...(warnings.length ? { warnings } : {}),
      };
    }
    function tear(index: number): IAutoMovieGarmentStretchFit.IReport {
      return refuse(
        topology[index]!.name + ": a drawn vertex is not finite, or the copies of one along a seam lie apart.",
      );
    }
    if (skin.length !== rest.length)
      return refuse(`The posed skin has ${skin.length} numbers, and the neutral one ${rest.length}.`);
    if (buffers.length !== charts.length)
      return refuse(`${charts.length} garments need a buffer each, and ${buffers.length} were given.`);
    charge(3, 3 * (width + 8));
    const delta: number[] = [
      skin[0]! - rest[0]!,
      skin[1]! - rest[1]!,
      skin[2]! - rest[2]!,
    ];
    // Detects arithmetic overflow in the translation delta.
    if (
      Math.abs(delta[0]!) === Infinity ||
      Math.abs(delta[1]!) === Infinity ||
      Math.abs(delta[2]!) === Infinity
    )
      return refuse("The skin has moved too far for a number.");
    let translation: boolean = true;
    let repeated: boolean = posed !== undefined;
    for (let i = 0; i < skin.length && (translation || repeated); ++i) {
      if (work) charge((translation ? 1 : 0) + (repeated ? 1 : 0),
        width + (translation ? 16 : 0) + (repeated ? 8 : 0));
      const current: number = skin[i]!;
      if (repeated) repeated = Object.is(current, posed!.skin[i]);
      if (translation) {
        const base = rest[i]!;
        const shift = delta[i % 3]!;
        translation = current - base === shift && current - shift === base;
      }
    }
    const used: Set<ArrayBufferLike> = new Set();
    if (ArrayBuffer.isView(skin)) used.add(skin.buffer);
    const current: ArrayLike<number>[] = [];
    if (obstacles) {
      for (const { id, mesh } of obstacles) {
        work?.debit("dependencies");
        const points = positions?.get(id);
        if (!points || points.length !== mesh.positions.length) {
          findings.push(
            `${id}: expected ${mesh.positions.length} posed coordinates, received ${points?.length ?? 0}.`,
          );
          continue;
        }
        if (ArrayBuffer.isView(points)) used.add(points.buffer);
        current.push(points);
      }
      if (findings.length) return refuse();
    }
    for (const [index, buffer] of buffers.entries()) {
      if (used.has(buffer.buffer))
        return refuse(topology[index]!.name + ": its buffer shares its memory with another one.");
      if (buffer.length !== charts[index]!.length)
        return refuse(`${topology[index]!.name}: its buffer has ${buffer.length} numbers in place of ${charts[index]!.length}.`);
      used.add(buffer.buffer);
    }
    // A branch can move while every skin row stays fixed. Recheck just
    // the separate surfaces against the physical coordinates and rounded drawing.
    function check(
      boxes: readonly IAutoMovieSoftBounds[],
      physicalBoxes: readonly IAutoMovieSoftBounds[],
      physicalLayers: readonly Float64Array[],
      exact: readonly boolean[],
      prior?: IChecked,
    ): number[][] | undefined {
      if (!obstacles || prior?.cleared?.every((rows, i) =>
        rows.every((value, row) => {
          charge(1, current[i] instanceof Float32Array ? 12 : 16);
          return Object.is(value, current[i]![row]);
        }))) return undefined;
      const snapshot = current.map((rows) => {
        reserve(rows.length * 8);
        charge(rows.length, rows.length * (rows instanceof Float32Array ? 12 : 16));
        return Array.from(rows);
      });
      const drawn = obstacles.map(
        ({ id, closed, mesh }, i): IAutoMovieGarmentWearer.IObstacle => ({
          id,
          closed,
          mesh: { ...mesh, positions: snapshot[i]! },
        }),
      );
      const inspect = branchClearance(drawn, work);
      for (const [i, layer] of topology.entries()) {
        const length = physicalLayers[i]!.length;
        let physicalReasons: ReturnType<typeof inspect>;
        const release = work?.reserve(length * 8);
        try {
          charge(length, length * 16);
          physicalReasons = inspect(
            {
              positions: Array.from(physicalLayers[i]!),
              indices: faces![i]!,
              normals: null,
              uvs: null,
              skin: null,
            },
            physicalBoxes[i]!,
            margins![i]!, work,
          );
        } finally {
          release?.();
        }
        if (physicalReasons.length) {
          for (const reason of physicalReasons) findings.push(layer.name + ": " + reason);
        } else if (!exact[i]) {
          const drawReasons = inspect(
            {
              positions: buffers[i]!,
              indices: faces![i]!,
              normals: null,
              uvs: null,
              skin: null,
            },
            boxes[i]!,
            margins![i]!, work,
          );
          for (const reason of drawReasons) findings.push(layer.name + ": " + reason);
        }
      }
      return snapshot;
    }
    const physicalPoses: (Float64Array | undefined)[] = [];
    const drawnPoses: (Float64Array | undefined)[] = [];
    const physical: Float64Array[] = [];
    const exactDraws: boolean[] = [];
    function weld(source: ArrayLike<number>, i: number): Float64Array | null {
      const { masses, particles } = limits[i]!.flat;
      reserve(3 * masses.length * 8);
      const pose = new Float64Array(3 * masses.length);
      const release = work?.reserve(masses.length);
      try {
        const written = new Uint8Array(masses.length);
        for (const [row, id] of particles.entries()) {
          const base = 3 * id;
          charge(3, 3 * (source instanceof Float32Array ? 4 : 8) + 1);
          const src = 3 * row;
          const x = source[src]!;
          const y = source[src + 1]!;
          const z = source[src + 2]!;
          // Carrier displacement can overflow before welding seam copies.
          if (AutoMovieGeometryMath.overflowsBinary64(x) || AutoMovieGeometryMath.overflowsBinary64(y) ||
              AutoMovieGeometryMath.overflowsBinary64(z))
            return null;
          if (written[id] === 1) {
            if (
              pose[base] !== x ||
              pose[base + 1] !== y ||
              pose[base + 2] !== z
            )
              return null;
          } else {
            charge(3, 25);
            pose[base] = x;
            pose[base + 1] = y;
            pose[base + 2] = z;
            written[id] = 1;
          }
        }
        for (let id = 0; id < masses.length; ++id)
          if (written[id] === 0) return null;
        return pose;
      } finally {
        release?.();
      }
    }
    function physicalPose(
      i: number,
      cache: (Float64Array | undefined)[] = physicalPoses,
      source: readonly Float64Array[] = physical,
    ): Float64Array | null {
      if (cache[i]) return cache[i]!;
      const pose = weld(source[i]!, i);
      if (pose) cache[i] = pose;
      return pose;
    }
    function drawnPose(i: number): Float64Array | null {
      if (exactDraws[i]) return physicalPose(i);
      if (drawnPoses[i]) return drawnPoses[i]!;
      const pose = weld(buffers[i]!, i);
      if (pose) drawnPoses[i] = pose;
      return pose;
    }
    function replay(prior: IChecked): IAutoMovieGarmentStretchFit.IReport {
      // A contact request adds measurements from the cached physical coordinates
      // without replaying settlement or changing the checked pose.
      let source = prior.report;
      if (touching && solver && !source.contacts) {
        const contacts: IAutoMovieGarmentStretchFit.IContact[] = [];
        const poseCache = prior.physicalPoses ?? (prior.physicalPoses = []);
        const failure = measureContacts(
          solver,
          contacts,
          poseCache,
          prior.physical ?? charts,
        );
        if (failure) return failure;
        source = { ...source, contacts };
      }
      const checked = check(
        prior.boxes,
        prior.physicalBoxes,
        prior.physical ?? charts,
        prior.exactDraws,
        prior,
      );
      if (descriptions && prior.descriptions)
        prior.descriptions.forEach((text, index) => { descriptions[index] = text; });
      const { contacts, ...plain } = source;
      work?.debit("operations", 1 + source.regions.length + (touching ? contacts?.length ?? 0 : 0));
      const report = structuredClone(touching && contacts ? source : plain);
      if (findings.length) return { ...report, success: false, findings };
      if (checked) prior.cleared = checked;
      prior.report = source;
      return report;
    }
    if (repeated && posed) {
      for (const [i, draw] of posed.draw.entries()) {
        work?.debit("traversed", draw.byteLength);
        buffers[i]!.set(draw);
      }
      return replay(posed);
    }
    // Reproduce the exact same Float32 draw from our private chart snapshot.
    // A nonzero translation can round differently and needs fresh evidence.
    const unchanged = !covered &&
      translation &&
      delta.every((value) => value === 0);
    if (unchanged && neutralReport) {
      for (const [i, chart] of charts.entries()) {
        work?.debit("traversed", chart.byteLength);
        buffers[i]!.set(chart);
      }
      return replay(neutralReport);
    }
    // Translation preserves every seam. For new deformations, compare just
    // the declared copies before carrying from their common source row.
    if (!translation && neutral.physicalVertices) {
      joinedSkin();
      for (const row of copies!) {
        const a: number = 3 * row;
        const b: number = 3 * shared![row]!;
        if (
          skin[a] === skin[b] &&
          skin[a +
          1] === skin[b +
          1] &&
          skin[a +
          2] === skin[b +
          2]
        )
          continue;
        // Let Geometry decide whether distinct coordinates still weld,
        // with the same declared source rows and rounding rule as at rest.
        try {
          AutoMovieGeometryGarment.garmentWearerRows({
            positions: skin,
            physicalVertices: neutral.physicalVertices,
          });
        } catch (error) {
          if (error instanceof Error)
            return refuse(`The posed skin has a broken seam. ${error.message}`);
          throw error;
        }
        break;
      }
    }
    // A skin that turns and moves as one piece carries its cloth along as it is.
    if (!translation) work?.debit("operations");
    const motion: ReturnType<typeof readRigidMotion> = translation
      ? null
      : readRigidMotion(rest, skin);
    if (!translation && !motion && !ready) {
      // Retry failed bindings on the next deformation.
      const resting: Float64Array[] = [];
      let complete = true;
      for (const index of charts.keys())
        if (!bind(index, resting, work, reserve)) complete = false;
      ready = complete;
    }
    if (!translation && !motion && carrier) {
      for (const warning of carrier.warnings ?? []) warnings.push(warning.reason);
      if (!carrier.success) carrier = undefined;
    }
    const body: IAutoMovieSoftBounds | undefined = charts.length ? bounds(skin, work) : undefined;
    const emptyWearer: IAutoMovieGarmentWearer = {
      positions: [],
      indices: [],
      joints: neutral.joints,
    };
    const boxes: IAutoMovieSoftBounds[] = [];
    const physicalBoxes: IAutoMovieSoftBounds[] = [];
    function admitted(index: number, rows: Float64Array | Float32Array): boolean {
      const { flat, stretch } = limits[index]!;
      work?.debit("operations");
      return garmentStretchAdmitted(flat, rows, stretch);
    }
    const zeroDelta: boolean = translation && delta[0] === 0 && delta[1] === 0 && delta[2] === 0;
    for (const [index, chart] of charts.entries()) {
      const buffer: Float32Array = buffers[index]!;
      let physicalRow: Float64Array;
      if (zeroDelta) {
        physicalRow = chart;
      } else if (translation) {
        reserve(chart.byteLength);
        physicalRow = new Float64Array(chart.length);
        charge(chart.length, chart.byteLength * 3);
        for (let i: number = 0; i < chart.length; ++i)
          physicalRow[i] = chart[i]! + delta[i % 3]!;
      } else if (motion) {
        reserve(chart.byteLength);
        physicalRow = new Float64Array(chart.length);
        charge(chart.length, chart.byteLength * 2);
        motion(chart, physicalRow);
      } else {
        const binding = bindings[index];
        if (bindingWarnings[index]) warnings.push(...bindingWarnings[index]!);
        if (!binding)
          return refuse(...bindingErrors[index] ?? [topology[index]!.name + ": cannot follow the skin."]);
        if (bindingErrors[index]) findings.push(...bindingErrors[index]!);
        const beneath: Float64Array[] = [];
        if (limits[index]!.sewn) {
          // The surfaces below settled in binary64 before this layer rests on them.
          for (let i: number = 0; i < index; ++i) {
            const positions: Float64Array | null = physicalPose(i);
            if (!positions) return tear(i);
            beneath.push(positions);
          }
        }
        reserve(chart.byteLength);
        physicalRow = new Float64Array(chart.length);
        const pairs: string[] = [];
        work?.debit("operations");
        const boundResult = binding(skin, physicalRow, beneath, (face) => {
          findings.push(`${topology[index]!.name}: collapsed skin triangle ${face} has no surviving neighbour to orient its offset.`);
        }, (face, other) => pairs.push(`${face} and ${other}`), (movement, tolerance) => {
          findings.push(`${topology[index]!.name}: settling left ${movement} m of movement above the ${tolerance} m tolerance.`);
        });
        if (boundResult === false)
          return refuse(topology[index]!.name + ": cannot follow the skin.");
        if (boundResult instanceof Float64Array) {
          charge(boundResult.length, boundResult.byteLength);
          // Check the solver output for overflow before using it under a second layer.
          for (let i: number = 0; i < boundResult.length; ++i)
            if (AutoMovieGeometryMath.overflowsBinary64(boundResult[i]!)) return tear(index);
          physicalPoses[index] = boundResult;
        }
        if (pairs.length)
          findings.push(`${topology[index]!.name}: ${pairs.length} pairs of its own triangles still pierce each other, first ${pairs[0]}.`);
      }
      physical.push(physicalRow);
      // Output writes belong to the owner of the binary32 buffers.
      work?.debit("traversed", physicalRow.byteLength);
      buffer.set(physicalRow);
      const exact: boolean = sameAsFloat32(physicalRow, buffer, work);
      exactDraws.push(exact);

      const limit = limits[index]!;
      if (!admitted(index, physicalRow)) {
        // A placement overflow tears the layer before the stretch test can classify it.
        for (let i: number = 0; i < physicalRow.length; ++i)
          if (AutoMovieGeometryMath.overflowsBinary64(physicalRow[i]!)) return tear(index);
        findings.push(
          topology[index]!.name + ": collapsed or overstretched physical triangle.",
        );
      } else if (!exact && !admitted(index, buffer)) {
        // Detects float32 conversion overflow or collapse in the draw positions.
        for (let i: number = 0; i < buffer.length; ++i)
          if (AutoMovieGeometryMath.overflowsBinary64(buffer[i]!)) return tear(index);
        findings.push(
          topology[index]!.name + ": collapsed or overstretched draw triangle.",
        );
      }

      const physBox: IAutoMovieSoftBounds = bounds(physicalRow, work);
      // Conversion to binary32 is monotone. Each drawn extremum is the
      // rounded physical extremum, including ties at a clearance margin.
      let drawBox = physBox;
      if (!exact) {
        const { min, max } = physBox;
        charge(6, 6 * Float64Array.BYTES_PER_ELEMENT);
        drawBox = {
          min: { x: Math.fround(min.x), y: Math.fround(min.y), z: Math.fround(min.z) },
          max: { x: Math.fround(max.x), y: Math.fround(max.y), z: Math.fround(max.z) },
        };
      }
      const underPhysical: IAutoMovieGarmentSolver.IObstacle[] = [];
      let underDiffers: boolean = false;
      for (let i = 0; i < index; ++i) {
        const lower = limits[i]!.thickness;
        const distance = upperMidpoint(lower.maximum, limit.thickness.maximum);
        if (separated(physBox, physicalBoxes[i]!, distance)) {
          // A rounded lower layer can enter the margin even when this
          // layer is exact. Its physical box says nothing about that draw.
          if (exact && !underDiffers && !exactDraws[i] && !separated(drawBox, boxes[i]!, distance))
            underDiffers = true;
          continue;
        }
        if (!solver)
          return refuse("Overlapping bounds require a clearance solver.");
        const positions = physicalPose(i);
        if (!positions) return tear(i);
        if (!exactDraws[i]) underDiffers = true;
        underPhysical.push({
          positions,
          indices: indices[i]!,
          thickness: lower,
          incidence: "indices",
          clearance: AutoMovieGeometryMath.midpoint(
            lower.base,
            limit.thickness.base,
          ),
        });
      }
      const margin: number = Math.max(limit.clearance, upperHalf(limit.thickness.maximum));
      const bodyNearPhysical: boolean = !separated(physBox, body!, margin);
      const overlapPhysical: boolean = underPhysical.length > 0 || bodyNearPhysical;
      let physicalClearanceOk: boolean = true;
      let preparedPhysicalClear: ReturnType<IAutoMovieGarmentSolver["prepareClearance"]> | undefined;
      if (overlapPhysical || (solver && (!translation || limit.sewn))) {
        if (!solver)
          return refuse("Overlapping bounds require a clearance solver.");
        const pose = physicalPose(index);
        if (!pose) return tear(index);
        work?.debit("operations");
        preparedPhysicalClear = solver.prepareClearance({
          support: {
            wearer: bodyNearPhysical
              ? { ...joinedSkin(skin), joints: neutral.joints }
              : emptyWearer,
            fabric: limit.fabric,
            clearance: limit.clearance,
          },
          under: underPhysical,
          thickness: limit.thickness,
          indices: indices[index]!,
          count: limit.flat.masses.length,
        });
        if (preparedPhysicalClear.success) work?.debit("operations");
        const errors = preparedPhysicalClear.success ? preparedPhysicalClear.value(pose) : preparedPhysicalClear.errors;
        if (errors) {
          physicalClearanceOk = false;
          for (const { reason } of errors)
            findings.push(topology[index]!.name + ": " + reason);
        }
      }
      // Independently verify the rounded draw buffer whenever binary32 rounding changed any vertex.
      if (physicalClearanceOk && (!exact || underDiffers)) {
        const underDrawn: IAutoMovieGarmentSolver.IObstacle[] = [];
        let drawnUnderChanged: boolean = false;
        for (let i = 0; i < index; ++i) {
          const lower = limits[i]!.thickness;
          if (
            separated(drawBox, boxes[i]!, upperMidpoint(lower.maximum, limit.thickness.maximum))
          )
            continue;
          if (!solver)
            return refuse("Overlapping bounds require a clearance solver.");
          const positions = drawnPose(i);
          if (!positions) return tear(i);
          // Each layer owns a distinct particle-index array. Equal list
          // lengths alone allow one departing obstacle to hide another.
          if (!exactDraws[i] || underPhysical[underDrawn.length]?.indices !== indices[i])
            drawnUnderChanged = true;
          underDrawn.push({
            positions,
            indices: indices[i]!,
            thickness: lower,
            incidence: "indices",
            clearance: AutoMovieGeometryMath.midpoint(
              lower.base,
              limit.thickness.base,
            ),
          });
        }
        const bodyNearDrawn: boolean = !separated(drawBox, body!, margin);
        const overlapDrawn: boolean = underDrawn.length > 0 || bodyNearDrawn;
        if (overlapDrawn || (solver && (!translation || limit.sewn))) {
          if (!solver)
            return refuse("Overlapping bounds require a clearance solver.");
          const pose = drawnPose(index);
          if (!pose) return tear(index);
          const canReuse: boolean = preparedPhysicalClear !== undefined &&
            preparedPhysicalClear.success &&
            !drawnUnderChanged &&
            underDrawn.length === underPhysical.length &&
            (!bodyNearDrawn || bodyNearPhysical);
          if (!canReuse) work?.debit("operations");
          const clearDrawn = canReuse
            ? preparedPhysicalClear!
            : solver.prepareClearance({
                support: {
                  wearer: bodyNearDrawn
                    ? { ...joinedSkin(skin), joints: neutral.joints }
                    : emptyWearer,
                  fabric: limit.fabric,
                  clearance: limit.clearance,
                },
                under: underDrawn,
                thickness: limit.thickness,
                indices: indices[index]!,
                count: limit.flat.masses.length,
              });
          if (clearDrawn.success) work?.debit("operations");
          const errors = clearDrawn.success ? clearDrawn.value(pose) : clearDrawn.errors;
          if (errors) for (const { reason } of errors)
            findings.push(topology[index]!.name + ": " + reason);
        }
      }
      physicalBoxes.push(physBox);
      boxes.push(drawBox);
    }
    function measureContacts(
      solver: IAutoMovieGarmentSolver,
      contacts: IAutoMovieGarmentStretchFit.IContact[],
      poseCache: (Float64Array | undefined)[] = physicalPoses,
      physicalSource: readonly Float64Array[] = physical,
    ): IAutoMovieGarmentStretchFit.IReport | undefined {
      if (!limits.length) return undefined;
      work?.debit("operations");
      const beneath: {
        inner: string | null; measure: ReturnType<IAutoMovieGarmentSolver["prepareGap"]>;
      }[] = [
        {
          inner: null,
          measure: solver.prepareGap({
            inner: joinedSkin(skin),
            solid: true,
          }),
        },
      ];
      for (const [i, { thickness }] of limits.entries()) {
        const positions = physicalPose(i, poseCache, physicalSource);
        if (!positions) return tear(i);
        const surface: IAutoMovieGarmentSolver.ISurface = {
          positions,
          indices: indices[i]!,
          incidence: "indices",
          thickness,
        };
        const outer: string = topology[i]!.name;
        for (const { inner, measure } of beneath) {
          work?.debit("operations");
          const { distance, at } = measure(surface);
          contacts.push({
            inner,
            outer,
            gap: distance,
            at,
          });
        }
        if (i + 1 < limits.length) {
          work?.debit("operations");
          beneath.push({ inner: outer, measure: solver.prepareGap({ inner: surface, solid: false }) });
        }
      }
      return undefined;
    }
    const contacts: IAutoMovieGarmentStretchFit.IContact[] | undefined = solver && touching
      ? []
      : undefined;
    if (solver && contacts) {
      const failure = measureContacts(solver, contacts);
      if (failure) return failure;
    }
    const cleared = check(boxes, physicalBoxes, physical, exactDraws);
    // Retain only the failed faces' descriptions. A later contact read reuses this exact pose.
    let details: string[] | undefined;
    const describeBare = (index: number, _face: number, _depth: number, text: string): void => {
      const { by } = requirements!.regions[index]!;
      const origins = topology.flatMap(({ name }, i) => {
        if (!by.includes(name)) return [];
        const { x, y, z } = limits[i]!.origin;
        return [`${name} (${x}, ${y}, ${z}) m`];
      });
      const route = translation
        ? delta.every((value) => value === 0)
          ? "rest"
          : "translation"
        : motion
          ? "rigid motion"
          : "skin binding";
      const detail = `${text} Layer origins: ${origins.join(", ")}. Draw from ${route}.`;
      (details ??= [])[index] = detail;
      if (descriptions) descriptions[index] = detail;
    };
    const anyDrawDiff: boolean = exactDraws.some((same) => !same);
    let covering: IAutoMovieGarmentStretchFit.IReport;
    if (measureCoverage) {
      const physicalCovering = measureCoverage(
        skin,
        physical,
        anyDrawDiff || findings.length ? undefined : covered,
        describeBare, work,
      );
      if (physicalCovering.success && anyDrawDiff) {
        details = undefined;
        if (descriptions) descriptions.length = 0;
        covering = measureCoverage(
          skin,
          buffers,
          findings.length ? undefined : covered,
          describeBare, work,
        );
      } else {
        covering = physicalCovering;
      }
    } else {
      covering = { success: true, regions: [] };
    }
    const report: IAutoMovieGarmentStretchFit.IReport = {
      ...covering,
      ...(contacts ? { contacts } : {}),
      ...(warnings.length ? { warnings } : {}),
    };
    if (findings.length) {
      return {
        ...report,
        success: false,
        findings,
      };
    }
    if (!covered) work?.debit("operations", 1 + report.regions.length + (contacts?.length ?? 0));
    if (unchanged)
      neutralReport = {
        report: structuredClone(report),
        boxes,
        physicalBoxes,
        exactDraws,
        ...(physicalPoses.some(Boolean) && { physicalPoses }),
        cleared,
        descriptions: details,
      };
    else if (!covered) {
      // Branch checks already retain every physical row. A later contact
      // request can weld missing particles from those same rows on demand.
      if (solver && !obstacles)
        for (const i of charts.keys()) physicalPose(i);
      const cachedPoses = solver ? physicalPoses : undefined;
      // Debit the entire copy before replacing any part of the last checked pose.
      if (work) {
        if (!posed) {
          reserve(skin.length * 8);
          for (const buffer of buffers) reserve(buffer.byteLength);
        }
        charge(skin.length, skin.length * (width + 8));
        for (const buffer of buffers) charge(buffer.length, 2 * buffer.byteLength);
      }
      if (!posed) posed = {
        skin: Float64Array.from(skin),
        draw: buffers.map((buffer) => buffer.slice()),
        report: structuredClone(report),
        boxes,
        physicalBoxes,
        exactDraws,
        ...(cachedPoses && { physicalPoses: cachedPoses }),
        ...(obstacles && { physical }),
        cleared,
        descriptions: details,
      };
      else {
        posed.skin.set(skin);
        for (const [i, draw] of posed.draw.entries()) draw.set(buffers[i]!);
        posed.report = structuredClone(report);
        posed.descriptions = details;
        posed.boxes = boxes;
        posed.physicalBoxes = physicalBoxes;
        posed.exactDraws = exactDraws;
        posed.physicalPoses = cachedPoses;
        posed.physical = obstacles ? physical : undefined;
        posed.cleared = cleared;
      }
    }
    return report;
  }
  const value: IAutoMovieGarmentStretchFit = { layers, update };
  return errors.length
    ? { success: false, value, errors }
    : { success: true, value };
}

/** Whether every physical binary64 coordinate survives binary32 rounding unchanged. */
function sameAsFloat32(physical: Float64Array, drawn: Float32Array, work?: IAutoMovieWorkObserver): boolean {
  for (let i: number = 0; i < physical.length; ++i) {
    work?.debit("operations");
    work?.debit("traversed", 12);
    if (physical[i] !== drawn[i]) return false;
  }
  return true;
}
