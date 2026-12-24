import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieRecoveryChartPatchBudgetFailure,
  IAutoMovieRecoveryEndpointControlOwner,
  IAutoMovieRecoveryEventChartInput,
  IAutoMovieRecoveryEventCompilationPolicy,
  IAutoMovieRecoveryEventCurveSource,
  IAutoMovieRecoveryEventDomainCompilation,
  IAutoMovieRecoveryNativeChartCompilation,
  IAutoMovieRecoveryNativeCurveOwner,
  IAutoMovieRecoveryNativeEndpoint,
} from "@automovie/interface";

import { findRecoveryComponentRoot } from "../connectivity/findRecoveryComponentRoot";
import { joinRecoveryComponents } from "../connectivity/joinRecoveryComponents";
import {
  readRecoveryFullParentControls,
} from "../event-curves/readRecoveryFullParentControls";
import { sameRecoveryCurvePoint } from "../event-curves/sameRecoveryCurvePoint";
import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { RecoveryTensorSide } from "../tensor-sides/RecoveryTensorSide";
import { compileRecoveryEventDomain } from "./compileRecoveryEventDomain";

/**
 * Compile one named chart while retaining its complete native boundary
 * owners and the oriented intervals used by each patch.
 */
export function compileRecoveryNativeNamedChart(
  input: IAutoMovieRecoveryEventChartInput,
  policy: IAutoMovieRecoveryEventCompilationPolicy,
):
  | IAutoMovieRecoveryChartPatchBudgetFailure
  | IAutoMovieRecoveryNativeChartCompilation {
  const result:
    | IAutoMovieRecoveryChartPatchBudgetFailure
    | IAutoMovieRecoveryEventDomainCompilation = compileRecoveryEventDomain(
      input,
      {
        ...policy,
        nativeParentBindings: true,
      },
    );
  if (!result.complete) return result;
  const recipe: IAutoMovieBicubicAtlasGeometry = result.recipe;
  const parent: number[] = recipe.controls.map(
    (
      _: IAutoMovieBicubicAtlasGeometry["controls"][number],
      i: number,
    ): number => i,
  );
  const rank: number[] = recipe.controls.map((): number => 0);
  const parents: Map<string, AutoMovieCubicBezierControls3> = new Map();
  for (const arc of [
    input.chart.bottom,
    input.chart.top,
    input.chart.left,
    input.chart.right,
  ])
    for (const p of arc.pieces) {
      const prior: AutoMovieCubicBezierControls3 | undefined = parents.get(
        p.source.authority,
      );
      if (
        prior &&
        !readRecoveryFullParentControls(p.source).every(
          (point: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
            sameRecoveryCurvePoint(point, prior[i]!),
        )
      )
        throw new RecoveryRefusal(
          "conflict",
          "One native cubic authority has distinct raw coefficients",
        );
      parents.set(p.source.authority, readRecoveryFullParentControls(p.source));
    }
  const owners: Map<string, IAutoMovieRecoveryNativeCurveOwner> = new Map();
  const endpoints: Map<string, IAutoMovieRecoveryNativeEndpoint> = new Map();
  function join(a: number, b: number): void {
    const x: IAutoMovieBicubicAtlasGeometry["controls"][number] =
        recipe.controls[a]!,
      y: IAutoMovieBicubicAtlasGeometry["controls"][number] =
        recipe.controls[b]!;
    if (x.x !== y.x || x.y !== y.y || x.z !== y.z)
      throw new RecoveryRefusal(
        "conflict",
        "Native endpoint values differ from their declared chart corner",
      );
    joinRecoveryComponents(parent, rank, a, b);
  }
  function add(point: Readonly<AutoMovieVector3Tuple>): number {
    const id: number = recipe.controls.length;
    recipe.controls.push({
      x: point[0] * 0.001,
      y: point[1] * 0.001,
      z: point[2] * 0.001,
    });
    parent.push(id);
    rank.push(0);
    return id;
  }
  function native(
    source: IAutoMovieRecoveryEventCurveSource,
  ): IAutoMovieRecoveryNativeCurveOwner {
    const nativeNet: AutoMovieCubicBezierControls3 =
      readRecoveryFullParentControls(source);
    if (!source.authority.trim())
      throw new RecoveryRefusal(
        "invalid-input",
        "A native cubic needs a name, four controls and two endpoint names",
      );
    if (
      source.start < 0 ||
      source.start > 1 ||
      source.end < 0 ||
      source.end > 1 ||
      source.start === source.end
    )
      throw new RecoveryRefusal(
        "invalid-input",
        "A native occurrence needs a nonempty oriented interval within zero and one",
      );
    let owner: IAutoMovieRecoveryNativeCurveOwner | undefined = owners.get(
      source.authority,
    );
    if (!owner) {
      const ids: number[] = nativeNet.map(add);
      owner = {
        id: source.authority,
        controlIds: [ids[0]!, ids[1]!, ids[2]!, ids[3]!],
        net: nativeNet,
      };
      owners.set(owner.id, owner);
    } else if (
      !nativeNet.every(
        (point: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
          sameRecoveryCurvePoint(point, owner!.net[i]!),
      )
    )
      throw new RecoveryRefusal(
        "conflict",
        "One native cubic authority has distinct coefficients",
      );
    for (const [k, name] of [
      [0, source.endpointAuthorities[0]],
      [3, source.endpointAuthorities[1]],
    ] as const) {
      if (!name.trim())
        throw new RecoveryRefusal(
          "invalid-input",
          "A native endpoint requires an explicit name",
        );
      const prior: IAutoMovieRecoveryNativeEndpoint | undefined =
        endpoints.get(name);
      if (prior) {
        if (!sameRecoveryCurvePoint(prior.position, nativeNet[k]))
          throw new RecoveryRefusal(
            "conflict",
            "One native endpoint authority has distinct raw coefficients",
          );
        join(prior.controlId, owner.controlIds[k]);
      } else
        endpoints.set(name, {
          position: nativeNet[k],
          controlId: owner.controlIds[k],
        });
    }
    return owner;
  }
  const bindings: NonNullable<
    IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
  > = [];
  for (let i: number = 0; i < recipe.patches.length; i++) {
    const patch: IAutoMovieBicubicAtlasGeometry["patches"][number] =
        recipe.patches[i]!,
      row: (typeof result.sourcePieces)[number] = result.sourcePieces[i]!;
    for (const originalSide of RecoveryTensorSide.ALL) {
      const outer: boolean =
        row.chart[RecoveryTensorSide.bound(originalSide)] ===
        RecoveryTensorSide.line(originalSide);
      if (!outer) continue;
      const occurrence: IAutoMovieRecoveryEventCurveSource =
        row.boundaryCoefficientSources[originalSide]!;
      const net: AutoMovieCubicBezierControls3 | undefined = parents.get(
        occurrence.authority,
      );
      if (!net)
        throw new RecoveryRefusal(
          "internal",
          "A compiled boundary interval has no original native parent",
        );
      const source: IAutoMovieRecoveryEventCurveSource = occurrence;
      const owner: IAutoMovieRecoveryNativeCurveOwner = native(source);
      const authored: RecoveryTensorSide.IInterval = {
        side: originalSide,
        start: source.start,
        end: source.end,
      };
      const { side, start, end }: RecoveryTensorSide.IInterval =
        input.winding === -1 ? RecoveryTensorSide.mirror(authored) : authored;
      bindings.push({
        patch: patch.id,
        side,
        authority: owner.id,
        start,
        end,
        normalFan: patch.id,
      });
      for (const [k, phase] of [
        [0, start],
        [3, end],
      ] as const)
        if (phase === 0 || phase === 1)
          join(
            patch.controlIds[RecoveryTensorSide.control(side, 4, 4, k)]!,
            owner.controlIds[phase === 0 ? 0 : 3],
          );
    }
  }
  recipe.boundaryAuthorities = [...owners.values()].map(
    (
      owner: IAutoMovieRecoveryNativeCurveOwner,
    ): NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
    >[number] => ({
      id: owner.id,
      controlIds: owner.controlIds,
    }),
  );
  recipe.boundaryBindings = bindings;
  const compact: Map<number, number> = new Map(),
    controls: IAutoMovieBicubicAtlasGeometry["controls"] = [];
  function id(value: number): number {
    const root: number = findRecoveryComponentRoot(parent, value);
    if (!compact.has(root)) {
      compact.set(root, controls.length);
      controls.push(recipe.controls[root]!);
    }
    return compact.get(root)!;
  }
  for (const patch of recipe.patches)
    patch.controlIds = patch.controlIds.map(id);
  for (const owner of recipe.boundaryAuthorities)
    owner.controlIds = [
      id(owner.controlIds[0]),
      id(owner.controlIds[1]),
      id(owner.controlIds[2]),
      id(owner.controlIds[3]),
    ];
  const endpointControlOwners: IAutoMovieRecoveryEndpointControlOwner[] = [
    ...endpoints,
  ].map(
    ([name, endpoint]: [
      string,
      IAutoMovieRecoveryNativeEndpoint,
    ]): IAutoMovieRecoveryEndpointControlOwner => ({
      id: name,
      controlId: id(endpoint.controlId),
    }),
  );
  recipe.controls = controls;
  return {
    ...result,
    recipe,
    endpointControlOwners,
    chartDirectionU: input.winding === -1 ? -1 : 1,
  };
}
