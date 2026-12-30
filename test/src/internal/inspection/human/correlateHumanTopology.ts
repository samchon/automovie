import {
  AutoMovieGeometryMeshInspectionOperations as Inspection,
  AutoMovieGeometryMeshTopologyOperations as Topology,
} from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanInspectionView } from "./IHumanInspectionView";

export interface IHumanMaskComponent {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly area: number;
  readonly touchesEdge: boolean;
}

interface IObservation {
  readonly islands: readonly IHumanMaskComponent[];
  readonly holes: readonly IHumanMaskComponent[];
}

/** A recorded sample in the native mask, never an inverse projection of a box. */
type IWitness = {
  readonly x: number;
  readonly y: number;
  readonly source: string;
} & (
  | { readonly type: "edge"; readonly vertices: readonly [number, number]; readonly face: number }
  | { readonly type: "opening"; readonly name: string; readonly borderingFaces: readonly [number, number] }
  | {
      readonly type: "occlusion";
      readonly visibleFace: number;
      readonly hiddenFace: number;
      /** Positive distances from the same camera along the same ray, in metres. */
      readonly visibleDepth: number;
      readonly hiddenDepth: number;
    }
);

export interface IHumanTopologySource {
  /** Capture record that supplied the physical mesh and projected samples. */
  readonly view: IHumanInspectionView;
  readonly mesh: IAutoMovieMesh;
  /** Mask of the complete subject or of a subset of its triangle owners. */
  readonly mask: "silhouette" | "part";
  /** Native component membership. Island i is i+1, hole i is -(i+1), other pixels are zero. */
  readonly labels?: Int32Array;
  readonly witnesses?: readonly IWitness[];
}

type EdgeKind = "open" | "non-manifold" | "inconsistent";
interface IFinding {
  readonly kind: "island" | "hole";
  readonly index: number;
  readonly component: IHumanMaskComponent;
  readonly evidence: (IWitness & { readonly defect?: EdgeKind })[];
  readonly missing: string[];
}

function sameCapture(view: IHumanInspectionView, other: IHumanInspectionView): boolean {
  return view.sha256.length > 0 && view.projectionKey.length > 0 &&
    view.sha256 === other.sha256 && view.projectionKey === other.projectionKey &&
    view.subject === other.subject && view.pose === other.pose && view.pass === other.pass &&
    view.region === other.region && view.view === other.view && view.direction === other.direction &&
    view.width === other.width && view.height === other.height && view.metresPerPixel === other.metresPerPixel;
}

/** Keep opposed lip margins distinct. Geometry's positional weld is a
 * separate observation, since coincident material points can be intentional. */
function inspectSource(mesh: IAutoMovieMesh) {
  const indices = Topology.triangleIndicesOf(mesh, "human inspection");
  const count = mesh.positions.length / 3;
  const incidences = new Map<number, number>();
  const edgeKey = (a: number, b: number): number => Math.min(a, b) * count + Math.max(a, b);
  const faceHas = (face: number, a: number, b: number): boolean => {
    for (let i = 0; i < 3; ++i)
      if (edgeKey(indices[3 * face + i]!, indices[3 * face + (i + 1) % 3]!) === edgeKey(a, b)) return true;
    return false;
  };
  const welded = Inspection.inspectMeshTopology(mesh);
  const defects = Inspection.measureMeshDefects(mesh);
  // A single directed use has sign +/-1. A second opposite use closes
  // the edge, a repeated direction gives +/-2, and further uses give 3.
  for (let i = 0; i < indices.length; ++i) {
    const a = indices[i]!;
    const b = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const key = edgeKey(a, b);
    const previous = incidences.get(key);
    const direction = a < b ? 1 : -1;
    incidences.set(key, previous === undefined ? direction :
      Math.abs(previous) === 1 ? previous + direction : 3);
  }
  const classify = (value: number): EdgeKind | undefined =>
    value === 0 ? undefined : value === 3 ? "non-manifold" : Math.abs(value) === 2 ? "inconsistent" : "open";
  const indexed = { open: 0, inconsistent: 0, "non-manifold": 0 };
  for (const value of incidences.values()) {
    const kind = classify(value);
    if (kind) ++indexed[kind];
  }
  return {
    report: {
      components: Inspection.countMeshComponents(mesh),
      indexed,
      welded: { ...welded, inconsistent: defects.filter((d) => d.kind === "inconsistent").length },
    },
    face: (f: number): boolean => Number.isInteger(f) && f >= 0 && f < indices.length / 3,
    edge: (face: number, a: number, b: number): EdgeKind | undefined => {
      if (a === b || !Number.isInteger(a) || !Number.isInteger(b) ||
        a < 0 || b < 0 || a >= count || b >= count || !faceHas(face, a, b)) return undefined;
      return classify(incidences.get(edgeKey(a, b))!);
    },
  };
}

/** Reject stale labels, including an island whose bounding box contains
 * unrelated pixels belonging to a nested hole or another island. */
function recordedComponents(
  view: IHumanInspectionView,
  findings: Map<number, IFinding>,
  labels: Int32Array,
): boolean {
  if (labels.length !== view.width * view.height) return false;
  const bounds = new Map<number, { x: number; y: number; right: number; bottom: number; area: number }>();
  for (let pixel = 0; pixel < labels.length; ++pixel) {
    const id = labels[pixel]!;
    if (id === 0) continue;
    if (!findings.has(id)) return false;
    const x = pixel % view.width;
    const y = Math.floor(pixel / view.width);
    const box = bounds.get(id);
    if (!box) bounds.set(id, { x, y, right: x, bottom: y, area: 1 });
    else {
      box.x = Math.min(box.x, x);
      box.y = Math.min(box.y, y);
      box.right = Math.max(box.right, x);
      box.bottom = Math.max(box.bottom, y);
      ++box.area;
    }
  }
  for (const [id, { component: c }] of findings) {
    const box = bounds.get(id);
    if (!box || box.area !== c.area || box.x !== c.x || box.y !== c.y ||
      box.right + 1 !== c.x + c.width || box.bottom + 1 !== c.y + c.height ||
      c.touchesEdge !== (box.x === 0 || box.y === 0 || box.right + 1 === view.width || box.bottom + 1 === view.height))
      return false;
  }
  return true;
}

/**
 * Relate mask observations to the exact construction mesh. Component
 * connectivity and containment describe the raster. A named opening is
 * recorded context, never permission to suppress a physical mesh defect.
 * @reference https://github.com/opencv/opencv/blob/4.x/modules/imgproc/src/connectedcomponents.cpp
 * @reference https://github.com/opencv/opencv/blob/4.x/modules/imgproc/src/contours_new.cpp
 */
export function correlateHumanTopology(
  view: IHumanInspectionView,
  observations: IObservation,
  source?: IHumanTopologySource,
): {
  readonly mesh: ReturnType<typeof inspectSource>["report"] | null;
  readonly findings: readonly IFinding[];
  readonly missing: readonly string[];
} {
  const byLabel = new Map<number, IFinding>();
  for (const kind of ["island", "hole"] as const) {
    const rows = kind === "island" ? observations.islands : observations.holes;
    rows.forEach((component, index) => {
      byLabel.set((kind === "island" ? 1 : -1) * (index + 1), {
        kind, index, component, evidence: [],
        missing: component.touchesEdge ? ["unclipped component"] : [],
      });
    });
  }
  const findings = Array.from(byLabel.values());
  const missing: string[] = [];
  if (!source || !sameCapture(view, source.view))
    return { mesh: null, findings, missing: [source ? "matching mesh capture record" : "source mesh"] };

  const { report: mesh, face, edge } = inspectSource(source.mesh);
  const labels = source.labels;
  if (!findings.length && !source.witnesses?.length && !labels) return { mesh, findings, missing };
  if (!labels || !recordedComponents(view, byLabel, labels))
    return { mesh, findings, missing: ["matching native component labels"] };

  for (const witness of source.witnesses ?? []) {
    const { x, y } = witness;
    const inside = Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < view.width && y < view.height;
    const finding = inside ? byLabel.get(labels[y * view.width + x]!) : undefined;
    if (!finding || !witness.source.trim()) {
      missing.push(`recorded component sample at ${x},${y}`);
      continue;
    }
    if (witness.type === "edge") {
      const defect = face(witness.face) && edge(witness.face, ...witness.vertices);
      if (defect) finding.evidence.push({ ...witness, defect });
      else finding.missing.push("incident source face and defective indexed edge");
    } else if (witness.type === "opening") {
      const [a, b] = witness.borderingFaces;
      if (finding.kind === "hole" && !finding.component.touchesEdge &&
        witness.name.trim() && a !== b && face(a) && face(b)) finding.evidence.push(witness);
      else finding.missing.push("named opening with two recorded bordering faces");
    } else {
      // A nearer part can obscure a selected owner. It cannot erase
      // the complete silhouette at a pixel occupied by that same body.
      if (source.mask === "part" && finding.kind === "hole" &&
        face(witness.visibleFace) && face(witness.hiddenFace) && witness.visibleFace !== witness.hiddenFace &&
        witness.visibleDepth > 0 && witness.visibleDepth < witness.hiddenDepth && Number.isFinite(witness.hiddenDepth))
        finding.evidence.push(witness);
      else finding.missing.push("part mask with ordered visible and hidden face depths");
    }
  }
  for (const finding of findings)
    if (!finding.evidence.length) finding.missing.push("same-camera mesh correspondence");
  return { mesh, findings, missing };
}
