import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryDirectedEdgeIncidence,
  IAutoMovieRecoveryFeatureChartCuts,
  IAutoMovieRecoveryFeatureChartCutsSubdivide,
  IAutoMovieRecoveryObservedMeshTopology,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { extractRecoveryFeatureChartSeams } from "./extractRecoveryFeatureChartSeams";
import {
  inspectRecoveryFeatureChartTopology,
} from "./inspectRecoveryFeatureChartTopology";
import { labelRecoveryFeatureChartFans } from "./labelRecoveryFeatureChartFans";
import { subdivideRecoveryFeatureChartCuts } from "./subdivideRecoveryFeatureChartCuts";

/** Split an oriented private source mesh along declared feature edges. */
export function createRecoveryFeatureChartCuts(
  input: IAutoMovieRecoveryFeatureChartCuts.IInput,
): IAutoMovieRecoveryFeatureChartCuts.IResult {
  type Feature = (typeof input.featureEdges)[number];
  function fail(reason: string, code: AutoMovieRecoveryRefusalCode): never {
    throw new RecoveryRefusal(
      code,
      `Unsupported feature chart cuts: ${reason}`,
    );
  }
  const count: number = input.verticesMm.length;
  if (
    count < 3 ||
    !input.triangles.length ||
    input.physicalKeys.length !== count ||
    input.occurrenceKeys.length !== count ||
    new Set(input.occurrenceKeys).size !== count ||
    [...input.physicalKeys, ...input.occurrenceKeys].some(
      (word: string): boolean => !word.length,
    ) ||
    input.triangleSourceFaces.length !== input.triangles.length ||
    input.triangleSourceFaces.some((id: number): boolean => id < 0)
  )
    fail(
      "aligned observations, unique occurrence keys and original face owners are required",
      "invalid-input",
    );
  const physicalPositions: Map<
    string,
    Readonly<AutoMovieVector3Tuple>
  > = new Map();
  for (let i: number = 0; i < count; i++) {
    const key: string = input.physicalKeys[i]!,
      previous: Readonly<AutoMovieVector3Tuple> | undefined =
        physicalPositions.get(key);
    if (
      previous &&
      previous.some(
        (x: number, k: number): boolean => x !== input.verticesMm[i]![k],
      )
    )
      fail("one physical key has conflicting coordinates", "conflict");
    physicalPositions.set(key, input.verticesMm[i]!);
  }
  const analyze: (
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
  ) => IAutoMovieRecoveryObservedMeshTopology =
    inspectRecoveryFeatureChartTopology(fail);
  const source: IAutoMovieRecoveryObservedMeshTopology = analyze(
    input.verticesMm,
    input.triangles,
  );
  if (source.components.length !== 1)
    fail("one edge-connected source component is required", "not-connected");
  const features: Map<number, Feature> = new Map(),
    provenance: Map<string, string> = new Map();
  for (const feature of input.featureEdges) {
    const key: number = keyRecoveryMeshEdge(feature.a, feature.b),
      rows: IAutoMovieRecoveryDirectedEdgeIncidence[] | undefined =
        source.edges.get(key);
    if (
      feature.a === feature.b ||
      rows?.length !== 2 ||
      features.has(key) ||
      !feature.sourceEdge ||
      feature.sourceFaces[0] === feature.sourceFaces[1] ||
      feature.angleDegrees <= 0 ||
      feature.angleDegrees > 180
    )
      fail(
        "features need unique interior edges and original crease provenance",
        "invalid-input",
      );
    const pair: number[] = rows
        .map(
          (row: IAutoMovieRecoveryDirectedEdgeIncidence): number =>
            input.triangleSourceFaces[row.face]!,
        )
        .sort((a: number, b: number): number => a - b),
      declared: number[] = [...feature.sourceFaces].sort(
        (a: number, b: number): number => a - b,
      );
    if (pair[0] !== declared[0] || pair[1] !== declared[1])
      fail(
        "a feature does not separate its declared original face pair",
        "invalid-input",
      );
    const word: string = `${pair[0]}:${pair[1]}`,
      previous: string | undefined = provenance.get(feature.sourceEdge);
    if (previous !== undefined && previous !== word)
      fail(
        "one original feature edge has conflicting source-face provenance",
        "conflict",
      );
    provenance.set(feature.sourceEdge, word);
    features.set(key, feature);
  }
  function faceWords(
    triangles: readonly (readonly [number, number, number])[],
    keys: readonly string[],
  ): string[] {
    return triangles.map((t: readonly [number, number, number]): string =>
      JSON.stringify(
        t
          .map((id: number): string => keys[id]!)
          .sort(AutoMovieGeometryText.compareCodeUnits),
      ),
    );
  }
  const fanLabels: (
    topology: IAutoMovieRecoveryObservedMeshTopology,
    keys: readonly string[],
    triangles: readonly (readonly [number, number, number])[],
    cuts: ReadonlyMap<number, Feature>,
  ) => Map<number, string>[] = labelRecoveryFeatureChartFans(
    faceWords,
    AutoMovieGeometryText.compareCodeUnits,
  );
  const initialFans: Map<number, string>[] = fanLabels(
    source,
    input.occurrenceKeys,
    input.triangles,
    features,
  ),
    collisions: Set<number> = new Set();
  for (const [key, feature] of features) {
    const rows: IAutoMovieRecoveryDirectedEdgeIncidence[] =
      source.edges.get(key)!;
    if (
      initialFans[feature.a]!.get(rows[0]!.face) ===
        initialFans[feature.a]!.get(rows[1]!.face) &&
      initialFans[feature.b]!.get(rows[0]!.face) ===
        initialFans[feature.b]!.get(rows[1]!.face)
    )
      collisions.add(key);
  }
  const {
    vertices,
    physical,
    occurrences,
    insertions,
    diagnostics,
    observationDisplacementUpperMm,
    triangles,
    owners,
    parents,
    expanded,
    subdivided,
  }: IAutoMovieRecoveryFeatureChartCutsSubdivide.IResult =
    subdivideRecoveryFeatureChartCuts(
      input,
      source,
      features,
      collisions,
      physicalPositions,
      analyze,
      fail,
      AutoMovieGeometryText.compareCodeUnits,
    );
  const labels: Map<number, string>[] = fanLabels(
    subdivided,
    occurrences,
    triangles,
    expanded,
  ),
    remap: Map<number, number>[] = Array.from(
      vertices,
      (): Map<number, number> => new Map(),
    );
  const cutVertices: Readonly<AutoMovieVector3Tuple>[] = [],
    cutPhysical: string[] = [],
    cutOccurrences: string[] = [],
    generatedKeys: Set<string> = new Set(occurrences);
  for (let vertex: number = 0; vertex < vertices.length; vertex++) {
    const words: string[] = [...new Set(labels[vertex]!.values())].sort(
      AutoMovieGeometryText.compareCodeUnits,
    ),
      ids: Map<string, number> = new Map();
    words.forEach((word: string, fan: number): void => {
      const key: string =
        fan === 0
          ? occurrences[vertex]!
          : `feature-fan:${JSON.stringify([occurrences[vertex], word])}`;
      if (fan > 0 && generatedKeys.has(key))
        fail("a fan occurrence identity collides", "conflict");
      generatedKeys.add(key);
      ids.set(word, cutVertices.length);
      cutVertices.push([...vertices[vertex]!]);
      cutPhysical.push(physical[vertex]!);
      cutOccurrences.push(key);
    });
    for (const [face, label] of labels[vertex]!)
      remap[vertex]!.set(face, ids.get(label)!);
  }
  const cutTriangles: [number, number, number][] = triangles.map(
    (
      t: readonly [number, number, number],
      face: number,
    ): [number, number, number] => [
      remap[t[0]]!.get(face)!,
      remap[t[1]]!.get(face)!,
      remap[t[2]]!.get(face)!,
    ],
  );
  const actual: IAutoMovieRecoveryObservedMeshTopology = analyze(
    cutVertices,
    cutTriangles,
  );
  for (let face: number = 0; face < cutTriangles.length; face++) {
    if (owners[face] !== input.triangleSourceFaces[parents[face]!])
      fail("fan materialization changed original face ownership", "internal");
    for (let k: number = 0; k < 3; k++)
      for (let axis: number = 0; axis < 3; axis++)
        if (
          !Object.is(
            cutVertices[cutTriangles[face]![k]!]![axis],
            vertices[triangles[face]![k]!]![axis],
          )
        )
          fail(
            "fan materialization changed an observation coordinate",
            "internal",
          );
  }
  for (const [key, rows] of subdivided.edges)
    if (!expanded.has(key)) {
      const images: number[] = rows.map(
        (row: IAutoMovieRecoveryDirectedEdgeIncidence): number =>
          keyRecoveryMeshEdge(
            remap[row.a]!.get(row.face)!,
            remap[row.b]!.get(row.face)!,
          ),
      );
      if (
        images.some((image: number): boolean => image !== images[0]) ||
        actual.edges.get(images[0]!)?.length !== rows.length
      )
        fail("fan materialization cut an undeclared edge", "internal");
    }
  for (const [key, feature] of expanded) {
    const rows: IAutoMovieRecoveryDirectedEdgeIncidence[] | undefined =
      subdivided.edges.get(key);
    if (rows?.length !== 2)
      fail(
        "an expanded feature lost its two original face incidents",
        "internal",
      );
    const banks: number[] = rows.map(
      (row: IAutoMovieRecoveryDirectedEdgeIncidence): number =>
        keyRecoveryMeshEdge(
          remap[feature.a]!.get(row.face)!,
          remap[feature.b]!.get(row.face)!,
        ),
    );
    if (
      banks[0] === banks[1] ||
      banks.some(
        (bank: number): boolean => actual.edges.get(bank)?.length !== 1,
      )
    )
      fail(
        "a requested feature does not have two distinct actual boundary banks",
        "internal",
      );
  }
  const words: string[] = faceWords(cutTriangles, cutOccurrences),
    components: number[][] = actual.components
      .map((faces: number[]): { faces: number[]; word: string } => ({
        faces,
        word: faces.reduce(
          (best: string, face: number): string =>
            AutoMovieGeometryText.compareCodeUnits(words[face]!, best) < 0
              ? words[face]!
              : best,
          words[faces[0]!]!,
        ),
      }))
      .sort((a: { word: string }, b: { word: string }): number =>
        AutoMovieGeometryText.compareCodeUnits(a.word, b.word),
      )
      .map((component: { faces: number[] }): number[] => component.faces);
  const charts: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"] = [],
    localOf: Map<number, number> = new Map(),
    chartOf: Map<number, number> = new Map();
  const componentCycles: Map<number, number[][]> = new Map();
  for (const cycle of actual.cycles) {
    const owner: number =
        actual.faceComponent[
          actual.edges.get(keyRecoveryMeshEdge(cycle[0]!, cycle[1]!))![0]!.face
        ]!,
      rows: number[][] = componentCycles.get(owner) ?? [];
    rows.push(cycle);
    componentCycles.set(owner, rows);
  }
  for (const component of components) {
    const ids: number[] = [
        ...new Set(
          component.flatMap((face: number): number[] => [
            ...cutTriangles[face]!,
          ]),
        ),
      ].sort((a: number, b: number): number =>
        AutoMovieGeometryText.compareCodeUnits(
          cutOccurrences[a]!,
          cutOccurrences[b]!,
        ),
      ),
      local: Map<number, number> = new Map(
        ids.map((id: number, ordinal: number): [number, number] => [
          id,
          ordinal,
        ]),
      );
    const faces: number[] = [...component].sort(
      (a: number, b: number): number =>
        AutoMovieGeometryText.compareCodeUnits(words[a]!, words[b]!),
    ),
      chart: number = charts.length;
    for (const [id, ordinal] of local) {
      if (chartOf.has(id))
        fail("one incident fan belongs to multiple edge components", "internal");
      localOf.set(id, ordinal);
      chartOf.set(id, chart);
    }
    const cycles: number[][] = (
      componentCycles.get(actual.faceComponent[component[0]!]!) ?? []
    ).map((cycle: number[]): number[] => {
      if (cycle.some((id: number): boolean => !local.has(id)))
        fail("one boundary crosses edge components", "internal");
      const start: number = cycle.reduce(
          (best: number, id: number): number =>
            AutoMovieGeometryText.compareCodeUnits(
              cutOccurrences[id]!,
              cutOccurrences[best]!,
            ) < 0
              ? id
              : best,
          cycle[0]!,
        ),
        at: number = cycle.indexOf(start);
      return [...cycle.slice(at), ...cycle.slice(0, at)].map(
        (id: number): number => local.get(id)!,
      );
    });
    cycles.sort((a: number[], b: number[]): number =>
      AutoMovieGeometryText.compareCodeUnits(
        cutOccurrences[ids[a[0]!]!]!,
        cutOccurrences[ids[b[0]!]!]!,
      ),
    );
    charts.push({
      id: `feature-chart.${chart}`,
      verticesMm: ids.map(
        (id: number): Readonly<AutoMovieVector3Tuple> => [...cutVertices[id]!],
      ),
      triangles: faces.map((face: number): [number, number, number] => [
        local.get(cutTriangles[face]![0])!,
        local.get(cutTriangles[face]![1])!,
        local.get(cutTriangles[face]![2])!,
      ]),
      physicalKeys: ids.map((id: number): string => cutPhysical[id]!),
      occurrenceKeys: ids.map((id: number): string => cutOccurrences[id]!),
      triangleSourceFaces: faces.map((face: number): number => owners[face]!),
      cycles,
    });
  }
  return extractRecoveryFeatureChartSeams(
    {
      subdivided,
      expanded,
      physical,
      occurrences,
      remap,
      actual,
      localOf,
      chartOf,
      charts,
      triangles,
      insertions,
      diagnostics,
      observationDisplacementUpperMm,
    },
    fail,
    AutoMovieGeometryText.compareCodeUnits,
  );
}
