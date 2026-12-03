import { AutoMovieEngineCurveMath64 } from "@automovie/engine";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryHermiteCurve,
  IAutoMovieRecoveryHermiteSpan,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Converts saved cubics and their coefficient publications between bases. */
export namespace AutoMovieRecoveryCurveConversion {
  /**
   * Returns a fresh Bernstein cubic with the saved physical and phase units.
   * Hermite derivatives become handles scaled by one third of the original span
   * width. Invalid or unrepresentable phases throw.
   */
  export function convertCurve(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    format: "bezier",
  ): IAutoMovieCubicBezierCurve64;
  /**
   * Returns a fresh Hermite cubic with the saved physical and phase units.
   * Bernstein endpoint handle differences are multiplied by three and divided
   * by the original span width. Invalid or unrepresentable phases throw.
   */
  export function convertCurve(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    format: "hermite",
  ): IAutoMovieRecoveryHermiteCurve;
  /**
   * Converts one saved cubic to the requested basis. Names, closure and phase
   * widths are preserved. The algebra uses binary64 arithmetic, so rounding can
   * affect a round trip. Invalid or unrepresentable phases throw.
   */
  export function convertCurve(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    format: AutoMovieRecoveryCurveFormat,
  ): IAutoMovieRecoveryCurveBundle.ICurve;
  export function convertCurve(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    format: AutoMovieRecoveryCurveFormat,
  ): IAutoMovieRecoveryCurveBundle.ICurve {
    if (
      curve.spans.length === 0 ||
      curve.phaseIntervals.length !== curve.spans.length ||
      !curve.phaseIntervals.every((width: number): boolean => width > 0)
    )
      throw new Error(
        "Cubic spans and their original positive phase widths are required",
      );
    return format === "hermite"
      ? { ...curve, type: "cubicHermite", spans: hermiteSpans(curve) }
      : { ...curve, type: "cubicBezier", spans: bezierSpans(curve) };
  }

  /**
   * Copies a saved Recovery record and converts each declared cubic to the
   * requested basis.
   *
   * The conversion covers fit curves, closed loops, open report arcs and
   * override curves. Rebound surface controls use the converted saved
   * authority. The returned record owns its arrays and metadata. An invalid
   * phase or inconsistent binding throws.
   */
  export function convertBundle<
    T extends IAutoMovieRecoveryCurveBundle,
    Format extends AutoMovieRecoveryCurveFormat,
  >(input: T, format: Format): AutoMovieRecoveryCurveData<T, Format>;
  export function convertBundle(
    input: IAutoMovieRecoveryCurveBundle,
    format: AutoMovieRecoveryCurveFormat,
  ): IAutoMovieRecoveryCurveBundle {
    const owned: IAutoMovieRecoveryCurveBundle = structuredClone(input);
    function curve(
      value: IAutoMovieRecoveryCurveBundle.ICurve,
    ): IAutoMovieRecoveryCurveBundle.ICurve {
      return AutoMovieRecoveryCurveConversion.convertCurve(value, format);
    }
    function sections(
      list: readonly IAutoMovieRecoveryCurveBundle.ISection[],
    ): IAutoMovieRecoveryCurveBundle.ISection[] {
      return list.map(
        (
          section: IAutoMovieRecoveryCurveBundle.ISection,
        ): IAutoMovieRecoveryCurveBundle.ISection => ({
          ...section,
          loops: section.loops.map(
            (loop: { curve: IAutoMovieRecoveryCurveBundle.ICurve }) => ({
              ...loop,
              curve: curve(loop.curve),
            }),
          ),
        }),
      );
    }
    const result: IAutoMovieRecoveryCurveBundle = {
      ...owned,
      ...(owned.curve === undefined ? {} : { curve: curve(owned.curve) }),
      ...(owned.loft === undefined
        ? {}
        : { loft: { ...owned.loft, sections: sections(owned.loft.sections) } }),
      ...(owned.sections === undefined
        ? {}
        : { sections: sections(owned.sections) }),
      ...(owned.reports === undefined
        ? {}
        : {
            reports: owned.reports.map(
              (report: {
                open: readonly { curve: IAutoMovieRecoveryCurveBundle.ICurve }[];
              }) => ({
                ...report,
                open: report.open.map(
                  (arc: { curve: IAutoMovieRecoveryCurveBundle.ICurve }) => ({
                    ...arc,
                    curve: curve(arc.curve),
                  }),
                ),
              }),
            ),
          }),
      ...(owned.curveOverrides === undefined
        ? {}
        : {
            curveOverrides: owned.curveOverrides.map(
              (override: { curve: IAutoMovieRecoveryCurveBundle.ICurve }) => ({
                ...override,
                curve: curve(override.curve),
              }),
            ),
          }),
    };
    AutoMovieRecoveryCurveConversion.rebindRecoveryCurveAuthorities(
      input,
      result,
    );

    // The result is the input's record with each declared curve place in the
    // requested basis, which is what the mapped type of the overload states.
    return result;
  }
  /**
   * Rewrites bound surface controls in a converted publication from its saved
   * curves.
   *
   * Supply the saved original and its converted copy. Each original control
   * must match the authority for its named curve and span. Shared control IDs
   * must resolve to identical values. Converted geometry receives a fresh
   * control list. Ambiguous curve names, invalid addresses or mismatches
   * throw.
   */
  export function rebindRecoveryCurveAuthorities(
    original: IAutoMovieRecoveryCurveBundle,
    converted: IAutoMovieRecoveryCurveBundle,
  ): void {
    const bound: boolean =
      original.tensorFamilies !== undefined ||
      original.analyticDomains !== undefined;
    const curved: boolean =
      (original.loft !== undefined && original.reports !== undefined) ||
      original.curveOverrides !== undefined;
    if (!bound || !curved) return;
    const external: boolean =
      original.loft === undefined && original.reports === undefined;

    // Each named curve owner, as saved and as converted, in the same order.
    const before: Map<string, readonly AutoMovieCubicBezierControls3[]> = named(
      original,
      external,
    );
    const after: Map<string, readonly AutoMovieCubicBezierControls3[]> = named(
      converted,
      external,
    );

    // The controls each converted geometry receives, by control id.
    const pending: Map<
      IAutoMovieBicubicAtlasGeometry,
      Map<number, AutoMovieVector3Tuple>
    > = new Map();
    function spans(
      name: string,
    ): readonly [
      readonly AutoMovieCubicBezierControls3[],
      readonly AutoMovieCubicBezierControls3[],
    ] {
      const first: readonly AutoMovieCubicBezierControls3[] | undefined =
        before.get(name);
      const second: readonly AutoMovieCubicBezierControls3[] | undefined =
        after.get(name);
      if (first === undefined || second === undefined)
        throw new Error("A surface binding names no unique saved curve");
      return [first, second];
    }
    function bind(
      source: IAutoMovieBicubicAtlasGeometry,
      target: IAutoMovieBicubicAtlasGeometry,
      id: number,
      was: Readonly<AutoMovieVector3Tuple>,
      now: Readonly<AutoMovieVector3Tuple>,
    ): void {
      const point: IAutoMovieVector3 | undefined = source.controls[id];
      if (point === undefined || target.controls[id] === undefined || id < 0)
        throw new Error("A curve binding requires an in-range control ID");
      if (
        was[0] * 0.001 !== point.x ||
        was[1] * 0.001 !== point.y ||
        was[2] * 0.001 !== point.z
      )
        throw new Error(
          "Original surface controls do not share their declared curve authority",
        );
      const next: AutoMovieVector3Tuple = [
        now[0] * 0.001,
        now[1] * 0.001,
        now[2] * 0.001,
      ];
      let owners: Map<number, AutoMovieVector3Tuple> | undefined =
        pending.get(target);
      if (owners === undefined) {
        owners = new Map();
        pending.set(target, owners);
      }
      const previous: AutoMovieVector3Tuple | undefined = owners.get(id);
      if (
        previous !== undefined &&
        previous.some((x: number, axis: number): boolean => x !== next[axis])
      )
        throw new Error(
          "Converted curves require conflicting values for one declared control authority",
        );
      owners.set(id, next);
    }

    // Tensor families: each boundary's spans bind four controls each.
    (original.tensorFamilies ?? []).forEach((family, index: number): void => {
      const target: IAutoMovieBicubicAtlasGeometry =
        converted.tensorFamilies![index]!.geometry;
      for (const boundary of family.boundaries) {
        const [was, now] = spans(boundary.curveName);
        if (
          was.length !== boundary.controlIds.length ||
          now.length !== boundary.controlIds.length
        )
          throw new Error(
            "Tensor binding cardinality differs from its curve authority",
          );
        boundary.controlIds.forEach(
          (controls: readonly number[], span: number): void => {
            if (controls.length !== 4)
              throw new Error("A tensor boundary span requires four controls");
            for (let k: number = 0; k < 4; k++)
              bind(
                family.geometry,
                target,
                controls[k]!,
                was[span]![k]!,
                now[span]![k]!,
              );
          },
        );
      }
    });

    // Analytic domains: each binding's span binds its authority's four controls.
    (original.analyticDomains ?? []).forEach((domain, index: number): void => {
      const target: IAutoMovieBicubicAtlasGeometry =
        converted.analyticDomains![index]!.geometry;
      const owners: Map<string, readonly number[]> = new Map();
      for (const owner of domain.geometry.boundaryAuthorities ?? []) {
        if (owners.has(owner.id))
          throw new Error("A native boundary authority must be unique");
        owners.set(owner.id, owner.controlIds);
      }
      for (const binding of domain.curveBindings) {
        // A standalone extension owns only its overrides; its unchanged external
        // curves remain the original bundle's authority, checked on apply.
        if (external && !before.has(binding.curveName)) continue;
        const [was, now] = spans(binding.curveName);
        if (was[binding.span] === undefined || now[binding.span] === undefined)
          throw new Error("A native binding requires a declared curve span");
        const ids: readonly number[] | undefined = owners.get(binding.authority);
        if (ids === undefined)
          throw new Error("A native binding names no boundary authority");
        for (let k: number = 0; k < 4; k++)
          bind(
            domain.geometry,
            target,
            ids[k]!,
            was[binding.span]![k]!,
            now[binding.span]![k]!,
          );
      }
    });

    for (const [geometry, owners] of pending) {
      const controls: IAutoMovieVector3[] = [...geometry.controls];
      for (const [id, value] of owners)
        controls[id] = {
          ...controls[id]!,
          x: value[0],
          y: value[1],
          z: value[2],
        };
      geometry.controls = controls;
    }
  }
}

/*
 * A cubic's spans as endpoint jets over each original phase width.
 */
function hermiteSpans(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
): IAutoMovieRecoveryHermiteSpan[] {
  return curve.type === "cubicHermite"
    ? curve.spans.map(
        (
          span: IAutoMovieRecoveryHermiteSpan,
        ): IAutoMovieRecoveryHermiteSpan => ({
          start: AutoMovieEngineCurveMath64.clone(span.start),
          end: AutoMovieEngineCurveMath64.clone(span.end),
          startDerivative: AutoMovieEngineCurveMath64.clone(span.startDerivative),
          endDerivative: AutoMovieEngineCurveMath64.clone(span.endDerivative),
        }),
      )
    : curve.spans.map(
        (
          span: AutoMovieCubicBezierControls3,
          index: number,
        ): IAutoMovieRecoveryHermiteSpan =>
          AutoMovieEngineCurveMath64.toHermite(span, curve.phaseIntervals[index]!),
      );
}

/*
 * A cubic's spans as Bernstein controls over each original phase width.
 */
function bezierSpans(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
): AutoMovieCubicBezierControls3[] {
  return curve.type === "cubicBezier"
    ? [...curve.spans]
    : curve.spans.map(
        (
          span: IAutoMovieRecoveryHermiteSpan,
          index: number,
        ): AutoMovieCubicBezierControls3 =>
          AutoMovieEngineCurveMath64.hermite(
            AutoMovieEngineCurveMath64.clone(span.start),
            AutoMovieEngineCurveMath64.clone(span.end),
            AutoMovieEngineCurveMath64.clone(span.startDerivative),
            AutoMovieEngineCurveMath64.clone(span.endDerivative),
            curve.phaseIntervals[index]!,
          ),
      );
}

/*
 * A record's named curves as Bernstein spans: from its curve overrides for an
 * external extension, otherwise from its loft loops and report arcs. Names must
 * be unique.
 */
function named(
  record: IAutoMovieRecoveryCurveBundle,
  external: boolean,
): Map<string, readonly AutoMovieCubicBezierControls3[]> {
  const curves: IAutoMovieRecoveryCurveBundle.ICurve[] = external
    ? (record.curveOverrides ?? []).map(
        (override: { curve: IAutoMovieRecoveryCurveBundle.ICurve }) =>
          override.curve,
      )
    : [
        ...(record.loft?.sections ?? []).flatMap(
          (section: IAutoMovieRecoveryCurveBundle.ISection) =>
            section.loops.map(
              (loop: { curve: IAutoMovieRecoveryCurveBundle.ICurve }) =>
                loop.curve,
            ),
        ),
        ...(record.reports ?? []).flatMap(
          (report: {
            open: readonly { curve: IAutoMovieRecoveryCurveBundle.ICurve }[];
          }) =>
            report.open.map(
              (arc: { curve: IAutoMovieRecoveryCurveBundle.ICurve }) =>
                arc.curve,
            ),
        ),
      ];
  const map: Map<string, readonly AutoMovieCubicBezierControls3[]> = new Map();
  for (const curve of curves) {
    if (map.has(curve.name))
      throw new Error("A bound publication needs one unique named curve owner");
    map.set(curve.name, bernstein(curve));
  }
  return map;
}

/*
 * A cubic's Bernstein spans, converting saved Hermite jets.
 */
function bernstein(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
): readonly AutoMovieCubicBezierControls3[] {
  return curve.type === "cubicBezier"
    ? curve.spans
    : curve.spans.map(
        (
          span: IAutoMovieRecoveryHermiteSpan,
          index: number,
        ): AutoMovieCubicBezierControls3 =>
          AutoMovieEngineCurveMath64.hermite(
            AutoMovieEngineCurveMath64.clone(span.start),
            AutoMovieEngineCurveMath64.clone(span.end),
            AutoMovieEngineCurveMath64.clone(span.startDerivative),
            AutoMovieEngineCurveMath64.clone(span.endDerivative),
            curve.phaseIntervals[index]!,
          ),
      );
}
