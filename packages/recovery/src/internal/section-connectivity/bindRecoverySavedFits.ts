import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieMeshPlaneContour,
  IAutoMovieMeshPlaneIntersection,
  IAutoMoviePlaneFrame,
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryHermiteCurve,
  IAutoMovieRecoveryHermiteSpan,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryOrderedContour,
  IAutoMovieRecoveryOrderedCuts,
  IAutoMovieRecoveryOrderedLineage,
  IAutoMovieRecoverySavedCurveBinding,
  IAutoMovieRecoverySectionObservation,
} from "@automovie/interface";

import {
  prepareRecoveryMeshIncidence,
} from "../chart-topology/prepareRecoveryMeshIncidence";
import { convertRecoveryCurve } from "../curve-conversion/convertRecoveryCurve";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import {
  findRecoverySourceOrientation,
} from "../mesh-measurement/findRecoverySourceOrientation";
import { isRecoverySavedFrame } from "./isRecoverySavedFrame";
import { observeRecoverySection } from "./observeRecoverySection";

/** Recover pointwise correspondence for selected saved cubics. */
export function bindRecoverySavedFits(
  input: IAutoMovieRecoveryOrderedLineage.IInput,
  cuts: IAutoMovieRecoveryOrderedCuts,
  targets: readonly IAutoMovieRecoveryOrderedLineage.ITarget[],
): IAutoMovieRecoverySavedCurveBinding[] {
  if (
    cuts.sourceIdentity !== input.sourceIdentity ||
    cuts.sourceSelectionIdentity !== input.sourceSelectionIdentity
  )
    throw new Error("Ordered cut artifact belongs to another source selection");
  const prepared: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
    prepareRecoveryMeshIncidence(input, input.verticesMm);
  const frame: IAutoMoviePlaneFrame = createRecoveryPlaneFrame(
    [0, 0, 0],
    input.axis,
    input.reference,
  );
  if (!isRecoverySavedFrame(cuts.frame, frame))
    throw new Error("Ordered cut artifact has a different physical frame");
  const orientations: Map<
    1 | -1,
    (
      plane: IAutoMoviePlaneFrame,
      polyline: IAutoMovieMeshPlaneContour,
    ) => number
  > = new Map();
  const seen: Set<string> = new Set();
  return targets.map(
    (
      target: IAutoMovieRecoveryOrderedLineage.ITarget,
    ): IAutoMovieRecoverySavedCurveBinding => {
      const base: Pick<
        IAutoMovieRecoverySavedCurveBinding,
        "coordinateMm" | "contourIndex" | "observationIdentity"
      > = {
        coordinateMm: target.coordinateMm,
        contourIndex: target.contourIndex,
        observationIdentity: target.observationIdentity,
      };
      const completedStages: NonNullable<
        IAutoMovieRecoverySavedCurveBinding["completedStages"]
      > = [];
      let replayFitQualification:
        | Omit<IAutoMoviePolylineFit, "curve">
        | undefined;
      try {
        const key: string = `${target.coordinateMm}:${target.contourIndex}`;
        if (seen.has(key)) throw new Error("Repeated saved-fit target");
        seen.add(key);
        const section:
          | IAutoMovieRecoveryOrderedCuts["sections"][number]
          | undefined = cuts.sections.find(
          (s: IAutoMovieRecoveryOrderedCuts["sections"][number]): boolean =>
            s.coordinateMm === target.coordinateMm &&
            s.observationIdentity === target.observationIdentity,
        );
        const raw: IAutoMovieRecoveryOrderedContour | undefined =
          section?.contours.find(
            (c: IAutoMovieRecoveryOrderedContour): boolean =>
              c.contourIndex === target.contourIndex,
          );
        if (!raw || raw.points.length < (raw.closed ? 3 : 2))
          throw new Error(
            "Saved-fit target has no qualified nondegenerate raw contour",
          );
        const savedSection:
          | IAutoMovieRecoveryOrderedLineage.IInput["savedSections"][number]
          | undefined = input.savedSections.find(
          (
            s: IAutoMovieRecoveryOrderedLineage.IInput["savedSections"][number],
          ): boolean =>
            s.coordinateMm === target.coordinateMm &&
            s.observationIdentity === target.observationIdentity,
        );
        const publication:
          | NonNullable<
              typeof savedSection
            >["sourceLineage"][number]["publication"]
          | undefined = savedSection?.sourceLineage.find(
          (
            r: NonNullable<typeof savedSection>["sourceLineage"][number],
          ): boolean => r.contourIndex === target.contourIndex,
        )?.publication;
        if (
          !publication ||
          ((!publication.success || publication.type !== "closed") &&
            (!publication.success || publication.type !== "open")) ||
          publication.curveName !== target.curve.name ||
          (publication.type === "closed") !== target.curve.closed
        )
          throw new Error(
            "Saved coefficient target is not its committed raw publication",
          );
        if (
          target.policy.toleranceMm <= 0 ||
          target.policy.cornerDegrees <= 0 ||
          target.policy.cornerDegrees >= 180 ||
          target.policy.maxSpans <= 0 ||
          ![1, -1].includes(target.policy.sourceOrientationSign)
        )
          throw new Error("Saved-fit policy is invalid");
        const sign: 1 | -1 = target.policy.sourceOrientationSign;
        if (!orientations.has(sign))
          orientations.set(sign, findRecoverySourceOrientation(prepared.mesh, sign));

        /**
         * Current section callback record, not evidence of historical
         * parameters.
         */
        type Trace =
          IAutoMovieRecoverySectionObservation.IInputOnAcceptedFitTrace;
        const traces: Trace[] = [];
        const plane: IAutoMoviePlaneFrame = {
          ...frame,
          origin: [
            frame.n[0] * target.coordinateMm,
            frame.n[1] * target.coordinateMm,
            frame.n[2] * target.coordinateMm,
          ],
        };
        // The private fitter borrows mutable tuples; own these copies without changing source metadata or casting away readonly.
        const points: IAutoMovieMeshPlaneIntersection[] = raw.points.map(
          (
            p: IAutoMovieRecoveryOrderedContour["points"][number],
          ): IAutoMovieMeshPlaneIntersection => ({
            p: [p.p[0], p.p[1], p.p[2]],
            a: p.a,
            b: p.b,
            t: p.t,
          }),
        );
        const observation: ReturnType<typeof observeRecoverySection> =
          observeRecoverySection({
            coordinateMm: target.coordinateMm,
            plane,
            contours: [{ closed: raw.closed, pts: points }],
            faceEdges: prepared.faceEdges,
            vertexFaces: prepared.vertexFaces,
            orientation: orientations.get(sign)!,
            policy: target.policy,
            name: "saved-fit-trace",
            onAcceptedFit: (trace: Trace): void => {
              traces.push(trace);
            },
          });
        if (!observation.success)
          return {
            ...base,
            status: "unavailable",
            diagnostic: observation.errors.map(({ reason }) => reason).join("\n"),
            completedStages: [...completedStages],
          };
        const observed: IAutoMovieRecoverySectionObservation.IResult = observation.value;
        const fitted: IAutoMovieCubicBezierCurve64 | undefined =
          observed.section.loops[0]?.curve ?? observed.report.open[0]?.curve;
        if (fitted !== undefined) {
          const openFit: (typeof observed.report.open)[number] | undefined =
            observed.report.open[0];
          if (
            observed.section.loops[0] === undefined &&
            openFit !== undefined
          ) {
            const { curve: _curve, ...quality }: IAutoMoviePolylineFit =
              openFit;
            replayFitQualification = quality;
          } else replayFitQualification = observed.report.fits[0];
          completedStages.push("replay-fit");
        }
        if (!fitted || traces.length !== 1)
          throw new Error(
            observed.report.diagnostics.join("; ") ||
              "Replay did not emit one accepted trace",
          );
        const converted:
          | IAutoMovieCubicBezierCurve64
          | IAutoMovieRecoveryHermiteCurve = convertRecoveryCurve(
          fitted,
          target.curve.type === "cubicHermite" ? "hermite" : "bezier",
        );
        if (!sameGeometry(converted, target.curve))
          throw new Error(
            "Replay coefficients, basis, degree or physical h differ from the saved curve; no phase map emitted",
          );
        completedStages.push("saved-geometry-equality");
        const trace: Trace = traces[0]!;
        if (
          trace.spans.length !== target.curve.spans.length ||
          trace.spans.some(
            (s: Trace["spans"][number], i: number): boolean => s.span !== i,
          )
        )
          throw new Error(
            "Accepted trace does not cover every saved span in order",
          );
        const starts: number[] = [0];
        for (const h of target.curve.phaseIntervals)
          starts.push(starts.at(-1)! + h);
        const samples: NonNullable<
          IAutoMovieRecoverySavedCurveBinding["samples"]
        > = [];
        for (const span of trace.spans) {
          if (
            span.parameters.length !== span.last - span.first + 1 ||
            span.parameters.some(
              (v: number, i: number): boolean =>
                v < 0 || v > 1 || (i > 0 && v <= span.parameters[i - 1]!),
            )
          )
            throw new Error(
              "Accepted trace has no strict pointwise parameter map",
            );
          for (let i: number = span.first; i <= span.last; i++) {
            const orderedIndex: number = i % raw.points.length;
            const rawPointIndex: number = trace.reversed
              ? raw.points.length - 1 - orderedIndex
              : orderedIndex;
            const parameter: number = span.parameters[i - span.first]!;
            samples.push({
              rawPointIndex,
              spanIndex: span.span,
              localParameter: parameter,
              fittedPhaseMm:
                starts[span.span]! +
                target.curve.phaseIntervals[span.span]! * parameter,
            });
          }
        }
        completedStages.push("accepted-sample-map");
        const hermite: IAutoMovieRecoveryHermiteCurve = convertRecoveryCurve(
          target.curve,
          "hermite",
        );
        const endpointJets: NonNullable<
          IAutoMovieRecoverySavedCurveBinding["endpointJets"]
        > = hermite.spans.map(
          (
            s: (typeof hermite.spans)[number],
            spanIndex: number,
          ): NonNullable<
            IAutoMovieRecoverySavedCurveBinding["endpointJets"]
          >[number] => ({
            spanIndex,
            widthMm: hermite.phaseIntervals[spanIndex]!,
            start: [...s.start],
            end: [...s.end],
            startDerivative: [...s.startDerivative],
            endDerivative: [...s.endDerivative],
          }),
        );
        completedStages.push("saved-endpoint-jets");
        return {
          ...base,
          status: "bound-exact-saved-cubic",
          diagnostic:
            "New accepted correspondence for an exact saved JSON numeric cubic replay; historical accepted parameters were not saved or independently verified. Original and replay fit errors remain separate; transverse surface jets remain unsupported",
          completedStages: [...completedStages],
          replayFitQualification,
          historicalAcceptedTraceVerified: false,
          reversed: trace.reversed,
          samples,
          endpointJets,
        };
      } catch (failure: unknown) {
        return {
          ...base,
          status: "unavailable",
          diagnostic:
            failure instanceof Error ? failure.message : String(failure),
          completedStages: [...completedStages],
          ...(replayFitQualification === undefined
            ? {}
            : { replayFitQualification }),
          ...(completedStages.includes("replay-fit")
            ? { historicalAcceptedTraceVerified: false as const }
            : {}),
        };
      }
    },
  );
}

/**
 * Whether two curves carry the same numeric cubic geometry, as saved-fit
 * binding compares them. Names are checked against publication before this
 * helper and are excluded here; type, units, closure, actual physical widths
 * and every span coordinate remain. Numbers compare with `===`: signed zero
 * is alike, and a NaN coefficient never matches.
 *
 * @param a The replayed curve.
 * @param b The saved curve.
 * @returns Whether every compared field and number is equal.
 */
function sameGeometry(
  a: IAutoMovieCubicBezierCurve64 | IAutoMovieRecoveryHermiteCurve,
  b: IAutoMovieCubicBezierCurve64 | IAutoMovieRecoveryHermiteCurve,
): boolean {
  return (
    a.type === b.type &&
    a.closed === b.closed &&
    a.unit === b.unit &&
    a.phaseUnit === b.phaseUnit &&
    sameNumbers(a.phaseIntervals, b.phaseIntervals) &&
    sameNumbers(coordinates(a), coordinates(b))
  );
}

/**
 * Every span's coordinates, in span and control order.
 *
 * @param curve The curve to read.
 * @returns The coordinates, three per control or endpoint record.
 */
function coordinates(
  curve: IAutoMovieCubicBezierCurve64 | IAutoMovieRecoveryHermiteCurve,
): number[] {
  const xyz = (p: Readonly<AutoMovieVector3Tuple>): number[] => [
    p[0],
    p[1],
    p[2],
  ];
  return curve.type === "cubicBezier"
    ? curve.spans.flatMap((net: AutoMovieCubicBezierControls3): number[] =>
        net.flatMap(xyz),
      )
    : curve.spans.flatMap((span: IAutoMovieRecoveryHermiteSpan): number[] =>
        [span.start, span.end, span.startDerivative, span.endDerivative].flatMap(
          xyz,
        ),
      );
}

/**
 * Whether two number lists have the same length and equal entries.
 *
 * @param a The first list.
 * @param b The second list.
 * @returns Whether every entry is `===` its counterpart.
 */
function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value: number, i: number): boolean => value === b[i]);
}
