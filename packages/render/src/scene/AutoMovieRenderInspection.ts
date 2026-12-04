import {
  AutoMovieEngineCollision,
  AutoMovieEngineGeometry,
  AutoMovieEnginePlayback,
} from "@automovie/engine";
import type {
  AutoMovieInspectionShade,
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieConstraintViolation,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionDroppedLabel,
  IAutoMovieInspectionFocus,
  IAutoMovieInspectionLabel,
  IAutoMovieInspectionLabelPlacement,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieMark,
  IAutoMovieMeshDefect,
  IAutoMovieObservedRenderResult,
  IAutoMoviePlacedContinuity,
  IAutoMoviePlacedContinuityTransformProps,
  IAutoMoviePlanInspectionTrailTimesProps,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieSceneCollision,
  IAutoMovieSectionPlane,
  IAutoMovieSubjectBox,
  IAutoMovieSweptCapsuleCollision,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";
import type { Matrix4, Object3D } from "three";

import { AutoMovieRenderPicture } from "../picture/AutoMovieRenderPicture";
import { AutoMovieRenderInspectionGeometry } from "./AutoMovieRenderInspectionGeometry";
import { AutoMovieRenderInspectionKinds } from "./AutoMovieRenderInspectionKinds";
import { AutoMovieRenderInspectionMarks } from "./AutoMovieRenderInspectionMarks";
import { AutoMovieRenderInspectionMaterial } from "./AutoMovieRenderInspectionMaterial";
import { AutoMovieRenderInspectionPalette } from "./AutoMovieRenderInspectionPalette";
import { AutoMovieRenderInspectionPath } from "./AutoMovieRenderInspectionPath";
import { AutoMovieRenderSceneRenderMode } from "./AutoMovieRenderSceneRenderMode";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderApplyInspectionProps } from "./IAutoMovieRenderApplyInspectionProps";
import type { IAutoMovieRenderInspectionHandle } from "./IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderInspectionMarkSet } from "./IAutoMovieRenderInspectionMarkSet";
import type { IAutoMovieRenderInspectionMeasured } from "./IAutoMovieRenderInspectionMeasured";
import type { IAutoMovieRenderInspectionOverlay } from "./IAutoMovieRenderInspectionOverlay";
import type { IAutoMovieRenderInspectionPath } from "./IAutoMovieRenderInspectionPath";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "./IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderObservePlacedSceneProps } from "./IAutoMovieRenderObservePlacedSceneProps";
import type { IAutoMovieRenderObservePlacedSceneResult } from "./IAutoMovieRenderObservePlacedSceneResult";
import type { IAutoMovieRenderSectionRenderer } from "./IAutoMovieRenderSectionRenderer";
import type { IAutoMovieRenderSelectPlacedChecksContinuity } from "./IAutoMovieRenderSelectPlacedChecksContinuity";
import type { IAutoMovieRenderSelectPlacedChecksCustody } from "./IAutoMovieRenderSelectPlacedChecksCustody";
import type { IAutoMovieRenderSelectPlacedChecksGripWindow } from "./IAutoMovieRenderSelectPlacedChecksGripWindow";
import type { IAutoMovieRenderSelectPlacedChecksProps } from "./IAutoMovieRenderSelectPlacedChecksProps";
import type { IAutoMovieRenderSelectPlacedChecksRule } from "./IAutoMovieRenderSelectPlacedChecksRule";
import type { IAutoMovieRenderSelectPlacedChecksSupportPhase } from "./IAutoMovieRenderSelectPlacedChecksSupportPhase";
import type { IAutoMovieRenderSelectPlacedChecksTrack } from "./IAutoMovieRenderSelectPlacedChecksTrack";
import type { IAutoMovieRenderViewerSubjectBounds } from "./IAutoMovieRenderViewerSubjectBounds";
import type { IAutoMovieRendererFrameCounters } from "./IAutoMovieRendererFrameCounters";
import type { IAutoMoviePlacedObligation } from "../internal/collision-inspection/IAutoMoviePlacedObligation";
import { MAXIMUM_INSPECTION_TRAIL_SAMPLES } from "../internal/diagnostic-overlays/MAXIMUM_INSPECTION_TRAIL_SAMPLES";
import { admitInspectionPatterns } from "../internal/inspection-identity/admitInspectionPatterns";
import { applyInspectionShadeImplementation } from "../internal/diagnostic-overlays/applyInspectionShadeImplementation";
import { buildInspectionMarks } from "../internal/diagnostic-overlays/buildInspectionMarks";
import type { ICollisionPartSurface } from "../internal/collision-inspection/ICollisionPartSurface";
import { readCollisionAllowance } from "../internal/collision-inspection/readCollisionAllowance";
import { createCollisionFinding } from "../internal/collision-inspection/createCollisionFinding";
import { createInspectionUnderlay } from "../internal/diagnostic-overlays/createInspectionUnderlay";
import type { IInspectionUnderlay } from "../internal/diagnostic-overlays/IInspectionUnderlay";
import type { CollisionSolidResult } from "../internal/collision-inspection/CollisionSolidResult";
import type { IFindCollisionWitnessProps } from "../internal/collision-inspection/IFindCollisionWitnessProps";
import { prepareCollisionSolidLookup } from "../internal/collision-inspection/prepareCollisionSolidLookup";
import { identifyInspectionPath } from "../internal/inspection-identity/identifyInspectionPath";
import { inspectNativePlacement } from "../internal/collision-inspection/inspectNativePlacement";
import { legendInspectionMarks } from "../internal/diagnostic-overlays/legendInspectionMarks";
import { matchInspectionIdentity } from "../internal/inspection-identity/matchInspectionIdentity";
import { matchInspectionPath } from "../internal/inspection-identity/matchInspectionPath";
import { measureInspectionGrid } from "../internal/diagnostic-overlays/measureInspectionGrid";
import { measurePlacedObligation } from "../internal/collision-inspection/measurePlacedObligation";
import { observeRendererFrameImplementation } from "../internal/inspection-identity/observeRendererFrameImplementation";
import { observeSweptCollision } from "../internal/collision-inspection/observeSweptCollision";
import { pickInspection } from "../internal/diagnostic-overlays/pickInspection";
import { placeInspectionUnderlay } from "../internal/diagnostic-overlays/placeInspectionUnderlay";
import type { IInspectionUnderlayPlacement } from "../internal/diagnostic-overlays/IInspectionUnderlayPlacement";
import { COLLISION_BOUND_BUDGET_REASON } from "../internal/collision-inspection/COLLISION_BOUND_BUDGET_REASON";
import { readCollisionMotion } from "../internal/collision-inspection/readCollisionMotion";
import { boundSweptCollision } from "../internal/collision-inspection/boundSweptCollision";
import type { ICollisionMotionPose } from "../internal/collision-inspection/ICollisionMotionPose";
import { measureCollisionDisplacement } from "../internal/collision-inspection/measureCollisionDisplacement";
import { readInspectionIdentities } from "../internal/inspection-identity/readInspectionIdentities";
import type { IInspectionIdentities } from "../internal/inspection-identity/IInspectionIdentities";
import { resolveCollisionHit } from "../internal/collision-inspection/resolveCollisionHit";
import type { CollisionHitResolution } from "../internal/collision-inspection/CollisionHitResolution";
import { resolveInspectionColors } from "../internal/diagnostic-overlays/resolveInspectionColors";
import { sampleInspectionTrails } from "../internal/diagnostic-overlays/sampleInspectionTrails";
import { applySectionPlanes } from "../internal/render-modes/applySectionPlanes";
import { restoreRenderModeState } from "../internal/render-modes/restoreRenderModeState";

/*
 * Every mesh defect kind the palette colours, in the palette's order.
 */
const DEFECT_KINDS: readonly IAutoMovieMeshDefect.Kind[] = [
  "open",
  "non-manifold",
  "inconsistent",
  "degenerate",
  "sliver",
];

/*
 * Legend entry of the trail kind.
 */
const TRAIL: ITrail = AutoMovieRenderInspectionKinds.trail!;

/*
 * Legend entry of the emphasised tick.
 */
const NOW: INow = AutoMovieRenderInspectionKinds["trail/now"]!;

const ROUTE: IRoute = AutoMovieRenderInspectionKinds["trail/route"]!;

/*
 * Every kind of work an observation may spend.
 */
const OBSERVE_COLLISION_MOTION_IMPLEMENTATION_LIMIT_KINDS: readonly (keyof AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits)[] = [
  "placements",
  "depth",
  "comparisons",
  "posedVertices",
  "surfaceTriangles",
  "parts",
];

/*
 * Every kind of work an observation may spend.
 */
const LIMIT_KINDS: readonly (keyof AutoMovieRenderInspection.IPlacedSceneCollisionLimits)[] = [
  "comparisons",
  "posedVertices",
  "surfaceTriangles",
  "sweptCells",
  "parts",
];

/*
 * Check name of the native placement and physical frame findings.
 */
const NATIVE_CHECK: string = "placed-transform";

/*
 * Check name of a rule's received contact evidence.
 */
const RECEIVED_CHECK: string = "received-contact";

/*
 * Check name of each obligation kind.
 */
const CHECK_NAMES: Readonly<Record<IInput["kind"], string>> = {
  support: "support",
  "scene-support": "support",
  grip: "grip",
  "scene-grip": "grip",
  step: "transform-continuity",
  custody: "custody",
  transform: "authored-transform",
  track: "authored-track",
};

/*
 * Source checks reported as optional and unsupported when no rule supplies
 * them.
 */
const SOURCE_CHECKS: readonly string[] = [
  "support",
  "grip",
  "transform-continuity",
  "custody",
  "authored-track",
];

/** Public operations for Auto Movie Render Inspection. */
export namespace AutoMovieRenderInspection {
  /** Props for observing renderer-confirmed work from one complete frame. */
  export interface IObserveRendererFrameProps<Output> {
    /** Renderer submission counters for the drawn frame. */
    renderer: IAutoMovieRendererFrameCounters;
    /** Draw one complete frame. */
    draw: () => Output;
  }

  /**
   * Draw one complete frame while measuring renderer-confirmed submissions.
   *
   * `WebGLRenderer.info` is the authority for calls and triangles because it is
   * updated after camera layers, frustum culling, geometry groups, draw ranges,
   * and material visibility have selected the work that reaches the renderer.
   * Disabling its per-render reset makes the measurement frame-wide: a dissolve
   * therefore includes the outgoing draw, incoming draw, and composite pass.
   *
   * The remaining budget dimensions deliberately stay `null`. Three exposes
   * renderer-lifetime allocations for some of them and no post-culling frame
   * count for the rest; a scene traversal would be an estimate, not an
   * observation.
   */
  export function observeRendererFrame<Output>(
    props: IObserveRendererFrameProps<Output>,
  ): IAutoMovieObservedRenderResult<Output> {
    return observeRendererFrameImplementation(props.renderer, props.draw);
  }
  /** Named input contract for applying a clipping section to a scene. */
  /** Scene, renderer and clipping plane for the inspection section. */
  export interface IApplySectionProps {
    /** Scene whose drawn materials receive the section plane. */
    scene: THREE.Scene;
    /** Renderer whose local clipping switch is borrowed. */
    renderer: IAutoMovieRenderSectionRenderer;
    /** Half-space removed from the scene. */
    section: IAutoMovieSectionPlane;
  }
  /** Named input and result contracts for applying an inspection shade. */
  /** Scene and shade to apply to its materials. */
  export interface IApplyShadeProps {
    /** Scene whose materials are shaded. */
    scene: THREE.Scene;
    /** Inspection shade to apply. */
    shade: AutoMovieInspectionShade;
  }
  /** Controls for updating the shade and restoring the scene. */
  export interface IApplyShadeResult {
    /** Bring the shade up to date before drawing. */
    update: () => void;
    /** Restore the scene's original materials. */
    restore: () => void;
  }
  /** Cut drawn scene materials and return a restoration callback. */
  export function applySection(
    props: AutoMovieRenderInspection.IApplySectionProps,
  ): () => void {
    const enabled: boolean = props.renderer.localClippingEnabled;
    const clipping: Map<
      THREE.Material,
      IApplyInspectionSectionImplementationClippingEntry
    > = new Map<
      THREE.Material,
      { planes: THREE.Plane[] | null; intersection: boolean }
    >();
    props.scene.traverse((object: THREE.Object3D): void => {
      if (!AutoMovieRenderThreeKind.isDrawn(object)) return;
      for (const one of [object.material].flat())
        if (!clipping.has(one))
          clipping.set(one, {
            planes: one.clippingPlanes,
            intersection: one.clipIntersection,
          });
    });
    applySectionPlanes({
      renderer: props.renderer,
      root: props.scene,
      planes: [props.section],
    });
    return (): void => {
      for (const [material, prior] of clipping) {
        if (
          (material.clippingPlanes?.length ?? 0) !== (prior.planes?.length ?? 0)
        )
          material.needsUpdate = true;
        material.clippingPlanes = prior.planes;
        material.clipIntersection = prior.intersection;
      }
      props.renderer.localClippingEnabled = enabled;
    };
  }
  /** Apply a named inspection shade and return update and restore operations. */
  export function applyShade(props: IApplyShadeProps): IApplyShadeResult {
    return applyInspectionShadeImplementation(props.scene, props.shade);
  }
  /** Named input contract for the focus operation. */
  /** A mark and the object whose frame it belongs to, when anchored. */
  export interface IFocusMark {
    /** Inspection mark to frame or highlight. */
    mark: IAutoMovieMark;
    /** Scene-space point used to anchor the mark. */
    anchor: THREE.Object3D | null;
  }

  /** What to frame and the drawn geometry from which its bounds are measured. */
  export interface IFocusProps {
    /** What to frame. */
    focus: IAutoMovieInspectionFocus;
    /** The drawn, selected objects. */
    objects: readonly IAutoMovieRenderInspectionPath[];
    /** The drawn marks with the objects their frames belong to. */
    marks: readonly IFocusMark[];
  }
  /**
   * Measure the world-space box a view's focus frames: the drawn objects and
   * marks a path pattern matches, or every drawn flagged mark, so a close-up on
   * a part or on a defect's region is one request.
   *
   * The boxes are those `AutoMovieRenderInspectionGeometry.measurePaths`
   * measures, joined into one. It throws when a pattern matches nothing drawn,
   * and when the flagged focus finds no flagged mark, saying no mark is
   * flagged.
   */
  export function focus(
    props: AutoMovieRenderInspection.IFocusProps,
  ): IAutoMovieRenderViewerSubjectBounds {
    const focus: IAutoMovieInspectionFocus = props.focus;
    const flagged: boolean = focus.type === "flagged";
    const boxes: IFocusInspectionBox[] =
      AutoMovieRenderInspectionGeometry.measurePaths({
        objects: flagged ? [] : props.objects,
        marks: flagged
          ? props.marks.filter(
              (entry: { mark: IAutoMovieMark }): boolean => entry.mark.flagged,
            )
          : props.marks,
        choose:
          focus.type === "pattern"
            ? (path: string): boolean => matchInspectionPath(path, focus.pattern)
            : (): boolean => true,
      });
    if (boxes.length === 0)
      throw new Error(
        focus.type === "flagged"
          ? "Inspection focus @flagged has nothing to frame: no mark is flagged"
          : `Inspection focus "${focus.pattern}" matches nothing drawn`,
      );
    return {
      min: {
        x: Math.min(
          ...boxes.map((box: { min: { x: number } }): number => box.min.x),
        ),
        y: Math.min(
          ...boxes.map((box: { min: { y: number } }): number => box.min.y),
        ),
        z: Math.min(
          ...boxes.map((box: { min: { z: number } }): number => box.min.z),
        ),
      },
      max: {
        x: Math.max(
          ...boxes.map((box: { max: { x: number } }): number => box.max.x),
        ),
        y: Math.max(
          ...boxes.map((box: { max: { y: number } }): number => box.max.y),
        ),
        z: Math.max(
          ...boxes.map((box: { max: { z: number } }): number => box.max.z),
        ),
      },
    };
  }
  /** Operations for production policy active on a placed scene. */
  /** Named inputs for checking collisions between consecutive placed frames. */
  /** A collision layer readable at any placed instant. */
  export interface IPlacedSceneCollisionMotionLayer
    extends AutoMovieRenderInspectionGeometry.ILayer {
    /** Distinct layer identity, shared with placed-frame rows. */
    readonly id: string;
    /** Layer-local seconds at this instant. */
    readonly localSeconds: number;
    /** Whether delivery requires this layer's collision obligations. */
    readonly required?: boolean;
    /** Named permitted contact. */
    readonly allowances?: readonly IAutoMovieSceneCollision.IAllowance[];
  }

  /** Work the observation may spend. */
  export interface IPlacedSceneCollisionMotionLimits {
    /** Extra instants that may be placed, including the preceding one. */
    placements: number;
    /** Halvings of the span allowed for one pair. */
    depth: number;
    /** Broad pair visits and subsequent contact and witness comparisons. */
    comparisons: number;
    /** Posed vertices for exact skin bounds and witnesses. */
    posedVertices: number;
    /** Triangle visits spent on closed surfaces. */
    surfaceTriangles: number;
    /** Collected parts over every placed instant, when bounded. */
    parts?: number;
  }

  /** The span, placement, layers and limits of one motion observation. */
  export interface IPlacedSceneCollisionMotionProps {
    /** The drawn sample's clock. */
    readonly time: IAutoMovieInspectionDiagnostics.ITime;
    /** Film seconds of the preceding output instant. */
    readonly fromSeconds: number;
    /** Whether the span between the two instants has a physical path. */
    readonly continuous: boolean;
    /** Places the scene at a film second through the playback placement. */
    readonly place: (filmSeconds: number) => void;
    /** Collision layers of the placed scene at a film second. */
    readonly layers: (
      filmSeconds: number,
    ) => readonly IPlacedSceneCollisionMotionLayer[];
    /** The initialized convex contact query. */
    readonly geometry: Pick<
      IAutoMoviePreparePhysicalGeometry.IQueries,
      "contact"
    >;
    /** Work the observation may spend. */
    readonly limits: IPlacedSceneCollisionMotionLimits;
    /** Filled at return with the work spent. */
    readonly spent?: IPlacedSceneCollisionMotionLimits;
  }
  /** Named inputs and result for placed-scene collision observation. */
  /** Work one observation may spend, by kind. */
  export interface IPlacedSceneCollisionLimits {
    /** Group, region, part, shape and witness comparisons. */
    comparisons: number;
    /** Posed vertices for exact skin bounds and witnesses. */
    posedVertices: number;
    /** Triangle visits spent testing points against closed surfaces. */
    surfaceTriangles: number;
    /** Elementary motion intervals. */
    sweptCells: number;
    /** Collected parts, when bounded; a frame that runs out defers its layer. */
    parts?: number;
  }

  /** Source-certified motion cell between two named parts. */
  export interface IPlacedSceneCollisionSweptCell {
    /** The two part paths. */
    readonly paths: readonly [string, string];
    /** The Engine cell, without the depth the layer's windows decide. */
    readonly props: Omit<
      IAutoMovieSweptCapsuleCollision.IProps,
      "maxPenetration"
    >;
    /** Film seconds minus layer seconds. */
    readonly filmOffset: number;
  }

  /** One source-owned layer after placement and world-matrix update. */
  export interface IPlacedSceneCollisionLayer
    extends AutoMovieRenderInspectionGeometry.ILayer {
    /** Distinct layer identity, the first element of every coverage key. */
    id: string;
    /** Layer-local seconds of this placement. */
    localSeconds: number;
    /** The layer's shot path, when known. */
    shotPath?: string;
    /** Whether delivery requires every collision obligation of this layer. */
    required?: boolean;
    /** Named permitted contact for placed frames and motion cells. */
    allowances?: readonly IAutoMovieSceneCollision.IAllowance[];
    /** Source-certified motion cells with permitted depth from allowances. */
    sweeps?: readonly IPlacedSceneCollisionSweptCell[];
  }

  /** The placed frame, layers, initialized contact query and work limits. */
  export interface IPlacedSceneCollisionProps {
    /** The sample clock. */
    time: IAutoMovieInspectionDiagnostics.ITime;
    /** The placed layers. */
    layers: readonly IPlacedSceneCollisionLayer[];
    /** The initialized convex contact query. */
    geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;
    /** Broad-phase refinement of overlapping groups. */
    refinement?: IAutoMovieSceneCollision.IProps["refinement"];
    /** Work the observation may spend. */
    limits: IPlacedSceneCollisionLimits;
    /** Filled at return with the work actually spent, for budget measurement. */
    spent?: IPlacedSceneCollisionLimits;
  }

  /** Collision findings and coverage rows for the frame. */
  export type IPlacedSceneCollisionResult = Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  >;
  /**
   * Select the production's declared checks active at one placed sample, for
   * `AutoMovieRenderInspection.observePlacedScene`.
   *
   * A support or grip contributes its phase or window containing the sample
   * second. Custody contributes the holder its schedule allows at that second
   * and reads the actual holder from the displayed scene graph. A continuity
   * track contributes its authored record at the live shot clock and, from the
   * second output frame on, the step from the previous output frame. The cut
   * decides that step's boundary and both shot clocks, so a retime, a seam, a
   * transition, a cut and a declared break follow the playback mapping, and the
   * rate limits apply over the elapsed shot-local seconds. A step whose
   * endpoint record is itself invalid is not compared; the record check reports
   * it.
   *
   * Nothing depends on a previous call, so a sample yields the same checks
   * whether it is reached forward, backward or by a jump.
   *
   * @param props The placed sample, the output rate and the declarations.
   * @returns The observer's checks for this sample, in declaration order.
   */
  export function selectPlacedChecks(
    props: IAutoMovieRenderSelectPlacedChecksProps,
  ): IAutoMovieRenderObservePlacedSceneCheck[] {
    const seconds: number = props.time.filmTime;
    const checks: IAutoMovieRenderObservePlacedSceneCheck[] = [];
    for (const support of props.supports ?? []) {
      const index: number = support.phases.findIndex(
        (phase: IAutoMovieRenderSelectPlacedChecksSupportPhase): boolean =>
          contains(phase, seconds),
      );
      const phase: IAutoMovieRenderSelectPlacedChecksSupportPhase | undefined =
        support.phases[index];
      if (phase === undefined) continue;
      checks.push({
        ...envelope(support, seconds),
        input: {
          kind: "scene-support",
          path: `${support.path}.phases[${index}]`,
          maxGap: support.maxGap,
          maxSlip: support.maxSlip,
          sample: {
            socket: phase.socket,
            support: phase.support,
            anchor: phase.anchor,
          },
        },
      });
    }
    for (const grip of props.grips ?? []) {
      const index: number = grip.windows.findIndex(
        (window: IAutoMovieRenderSelectPlacedChecksGripWindow): boolean =>
          contains(window, seconds),
      );
      const window: IAutoMovieRenderSelectPlacedChecksGripWindow | undefined =
        grip.windows[index];
      if (window === undefined) continue;
      checks.push({
        ...envelope(grip, seconds),
        input: {
          kind: "scene-grip",
          path: `${grip.path}.windows[${index}]`,
          maxDistance: grip.maxDistance,
          maxAngle: grip.maxAngle,
          sample: {
            hand: window.hand,
            prop: window.prop,
            expected: readGripExpected(window.expected, seconds),
          },
        },
      });
    }
    for (const custody of props.custody ?? []) {
      const entry: IScheduleEntry | undefined = custody.schedule.reduce<
        IScheduleEntry | undefined
      >(
        (current: IScheduleEntry | undefined, next: IScheduleEntry) =>
          next.from <= seconds &&
          (current === undefined || next.from >= current.from)
            ? next
            : current,
        undefined,
      );
      if (entry === undefined) continue;
      const holder: string | null | undefined = holderOf(props.scene, custody);
      checks.push({
        ...envelope(custody, seconds),
        input: {
          kind: "custody",
          path: custody.path,
          allowed: [entry.holder],
          ...(holder === undefined ? {} : { holder }),
        },
      });
    }
    if (props.continuity !== undefined)
      for (const track of props.continuity.tracks)
        checks.push(...trackChecks(props, props.continuity, track));
    return checks;
  }
  /**
   * Observe displayed native placement and the source checks selected for a
   * placed sample. It reads current world matrices and never seeks or chooses
   * intended contact ownership itself.
   *
   * @param props The original scene, delivery camera, placed clock and checks.
   * @returns Findings and coverage for this placed observation.
   */
  export function observePlacedScene(
    props: IAutoMovieRenderObservePlacedSceneProps,
  ): IAutoMovieRenderObservePlacedSceneResult {
    /*
     * Audit the actual visible native placement and any independent source rules.
     * Default coverage reads active native transforms and the available physical
     * snapshot. Unavailable source intent is reported as optional coverage.
     *
     * Precondition: the host has settled every world matrix of the scene and the
     * camera, as `observePlacedInspection` does. The observer reads each
     * displayed `matrixWorld` as drawn and never recomposes it. Native findings
     * address a node by `autoMovieInspectionEntityPathOf`, which stays unique when
     * names repeat.
     */
    const { scene, camera, physicalFrame, checks, time } = props;
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [
      { check: NATIVE_CHECK, key: "scene", required: true, success: true },
    ];
    inspectNativePlacement(scene, camera, findings);
    if (physicalFrame !== undefined)
      for (const [body, segments] of Object.entries(physicalFrame.bodies))
        for (const [bone, segment] of Object.entries(segments)) {
          const result: IAutoMoviePlacedContinuity.IResult =
            AutoMovieEngineCollision.measurePlacedContinuity({
              kind: "transform",
              path: `physical.bodies[${JSON.stringify(body)}][${JSON.stringify(bone)}]`,
              observation: {
                kind: "present",
                transform: {
                  translation: segment.position,
                  rotation: segment.rotation,
                  scale: { x: 1, y: 1, z: 1 },
                },
              },
            });
          if (result.success)
            appendViolations(
              findings,
              NATIVE_CHECK,
              "scene",
              [],
              result.violations,
              {},
            );
        }

    const matrices: Map<Object3D, Matrix4 | undefined> = new Map();
    const provided: Set<string> = new Set();
    for (const rule of checks ?? []) {
      const check: string = CHECK_NAMES[rule.input.kind];
      provided.add(check);
      const identity: IIdentity = {
        check,
        key: rule.key,
        required: rule.required,
        ...(rule.paths === undefined ? {} : { paths: rule.paths }),
      };
      const evidence: IAutoMovieInspectionDiagnostics.ICoverage | undefined = receivedCoverage(
        rule,
        check,
        time,
      );
      if (evidence !== undefined) coverage.push(evidence);
      const observed: IAutoMoviePlacedObligation = measurePlacedObligation(
        scene,
        matrices,
        rule.input,
      );
      if (!observed.success) {
        coverage.push({
          ...identity,
          success: false,
          type: observed.type,
          reason: observed.reason,
        });
        continue;
      }
      coverage.push({ ...identity, success: true });
      if (observed.violations.length === 0) continue;
      const located: IAutoMovieInspectionDiagnostics.IWitness =
        time !== undefined &&
        observed.witness.time?.filmTime === time.filmTime
          ? { ...observed.witness, time }
          : observed.witness;
      appendViolations(
        findings,
        check,
        rule.key,
        rule.paths ?? [],
        observed.violations,
        withReceivedContact(located, rule, time),
      );
    }
    for (const check of SOURCE_CHECKS)
      if (!provided.has(check))
        coverage.push({
          check,
          key: "source",
          required: false,
          success: false,
          type: "unsupported",
          reason:
            "This placed occurrence supplies no authored observation or expectation for this check.",
        });
    return { findings, coverage };
  }
  /**
   * Observe one already placed scene frame for external contact and certified
   * interval violations. Every drawn object of a layer is collected once; the
   * result reports confirmed findings and unresolved coverage under the
   * supplied work limits.
   *
   * @param props The clock, layers, contact query, refinement and work limits.
   * @returns Findings and coverage rows for the frame.
   */
  export function observePlacedSceneCollisions(
    props: AutoMovieRenderInspection.IPlacedSceneCollisionProps,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
    const budget: AutoMovieRenderInspection.IPlacedSceneCollisionLimits = {
      ...props.limits,
    };
    if (!Object.values(budget).every((n: number): boolean => n >= 0))
      throw new Error("Invalid placed collision clock or work limit");
    const layers: Set<string> = new Set();
    for (const layer of props.layers) {
      if (!layer.id.trim() || layers.has(layer.id))
        throw new Error(
          "Placed collision layers need distinct nonempty identities",
        );
      layers.add(layer.id);
      observeLayer(props, layer, budget, findings, coverage);
    }
    if (props.spent !== undefined)
      for (const kind of LIMIT_KINDS) {
        const limit: number | undefined = props.limits[kind];
        const left: number | undefined = budget[kind];
        if (limit !== undefined && left !== undefined)
          props.spent[kind] = limit - left;
      }
    return { findings, coverage };
  }
  /**
   * Check the motion between the preceding output instant and the placed one
   * for crossings that neither placed frame shows, by bounded subdivision.
   *
   * Both endpoints are placed through the subject's own synchronous placement.
   * A pair is examined when it is external, neither endpoint confirms it, its
   * motion exceeds half the thinner part's thickness, and its conservative
   * swept bounds overlap: each endpoint box enlarged by half of the part's
   * largest feature displacement, which covers a rotation of up to half a turn.
   * The interval is bisected at placed instants until a midpoint confirms the
   * pair, every remaining span moves less than that half-thickness or leaves
   * the swept bounds apart, or a work limit is reached. The comparison budget
   * covers broad pair visits as well as their contact and witness queries.
   * No interval crossing a cut or a declared break is examined. The drawn
   * instant is placed again before returning, so every host keeps drawing it.
   *
   * @param props The span, its continuity, the placement and layer readers, the
   *   contact query and the work limits.
   * @returns Sub-frame findings with their bracketing span, and one coverage
   *   row per layer and per unresolved pair.
   */
  export function observePlacedSceneCollisionMotion(
    props: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
    const to: number = props.time.filmTime;
    const from: number = props.fromSeconds;
    const endLayers: readonly IPlacedSceneCollisionMotionLayer[] =
      props.layers(to);
    const required: Map<string, boolean> = new Map();
    for (const layer of endLayers) required.set(layer.id, layer.required ?? false);
    function row(
      key: string,
      layer: string,
      status: "checked" | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
      reason: string,
      paths?: readonly string[],
    ): void {
      const obligation: boolean = required.get(layer) ?? false;
      const location = {
        basis: "swept" as const,
        ...(paths === undefined ? {} : { paths }),
      };
      coverage.push(
        status === "checked"
          ? {
              check: "collision",
              key,
              required: obligation,
              success: true,
              ...location,
            }
          : {
              check: "collision",
              key,
              required: obligation,
              success: false,
              type: status,
              reason,
            },
      );
    }
    function layerRow(
      status: "checked" | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
      reason: string,
    ): void {
      for (const id of required.keys())
        row(JSON.stringify([id, "motion"]), id, status, reason);
    }
    if (from >= to) {
      layerRow("excluded", "no-preceding-motion");
      return { findings, coverage };
    }
    if (!props.continuous) {
      layerRow("excluded", "cut");
      return { findings, coverage };
    }
    const budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits = {
      ...props.limits,
    };
    const instants: Map<number, IInstant> = new Map();
    let placed: IInstant;
    function place(seconds: number, readMotion: boolean): IInstant | "budget" {
      if (budget.placements === 0) return "budget";
      --budget.placements;
      props.place(seconds);
      return (placed = readInstant(
        seconds,
        props.layers(seconds),
        budget,
        props.geometry,
        readMotion,
      ));
    }
    function exact(state: ILayerState): ILayerState | "budget" | undefined {
      // A witness replay rebinds displayed parts and surfaces. The original
      // instant already holds the feature poses read by the swept search.
      if (
        placed.seconds !== state.seconds &&
        place(state.seconds, false) === "budget"
      )
        return "budget";
      const current: ILayerState | undefined = placed.layers.get(state.layerId);
      return current?.localSeconds === state.localSeconds ? current : undefined;
    }
    function at(seconds: number): IInstant | "budget" {
      const known: IInstant | undefined = instants.get(seconds);
      if (known !== undefined) return known;
      const instant: IInstant | "budget" = place(seconds, true);
      if (instant === "budget") return instant;
      instants.set(seconds, instant);
      return instant;
    }
    const limited: Map<string, string> = new Map();
    try {
      const end: IInstant = (placed = readInstant(
        to,
        endLayers,
        budget,
        props.geometry,
        true,
      ));
      instants.set(to, end);
      const start: IInstant | "budget" = at(from);
      if (start === "budget") {
        layerRow("deferred", "motion-placement-limit");
        return { findings, coverage };
      }
      for (const [id, last] of end.layers) {
        const first: ILayerState | undefined = start.layers.get(id);
        if (first === undefined) continue;
        if (first.collected.truncated || last.collected.truncated) {
          limited.set(id, "motion-subdivision-limit");
          continue;
        }
        if (first.collected.boundsDeferred || last.collected.boundsDeferred)
          limited.set(id, "motion-posed-vertex-limit");
        for (const candidate of candidates(first, last, budget)) {
          if (candidate === "budget") {
            limited.set(id, "motion-comparison-limit");
            break;
          }
          const [a, b] = candidate;
          const paths: readonly string[] = [a, b];
          const key: string = JSON.stringify([id, "motion", ...paths]);
          const begin: IAtOutcome = witnessAt(first, a, b, budget, exact);
          if (begin.kind === "witness") continue;
          const finish: IAtOutcome = witnessAt(last, a, b, budget, exact);
          if (finish.kind === "witness") continue;
          const outcome: IOutcome =
            begin.kind === "limit"
              ? begin
              : finish.kind === "limit"
                ? finish
                : bisect(
                    { id, a, b, at, exact, budget, depth: props.limits.depth },
                    from,
                    to,
                  );
          if (outcome.kind === "clear") continue;
          if (outcome.kind === "limit") {
            if (!limited.has(id)) limited.set(id, outcome.reason);
            row(key, id, "deferred", outcome.reason, paths);
            continue;
          }
          row(key, id, "checked", "", paths);
          findings.push(
            createCollisionFinding(
              key,
              paths,
              "sweep",
              true,
              outcome.separation,
              0,
              outcome.point,
              {
                time: { filmTime: outcome.seconds },
                interval: { start: outcome.from, end: outcome.to },
              },
            ),
          );
        }
      }
    } finally {
      props.place(to);
      if (props.spent !== undefined)
        for (const kind of OBSERVE_COLLISION_MOTION_IMPLEMENTATION_LIMIT_KINDS) {
          const limit: number | undefined = props.limits[kind];
          const left: number | undefined = budget[kind];
          if (limit !== undefined && left !== undefined)
            props.spent[kind] = limit - left;
        }
    }
    for (const id of required.keys()) {
      const reason: string | undefined = limited.get(id);
      row(
        JSON.stringify([id, "motion"]),
        id,
        reason === undefined ? "checked" : "deferred",
        reason ?? "",
      );
    }
    return { findings, coverage };
  }
  /**
   * Draw sampled trails as marks for one drawn second: each moving object's
   * path as a line through its samples with a tick at every sample, and the
   * sample of the drawn second emphasised.
   *
   * Per trail, at path `<object path>/trail`: a polyline of kind `trail`
   * through the samples in time order, a points mark of the same kind with one
   * tick per sample, and a points mark of kind `trail/now` while `seconds` lies
   * in the sampled segment. Inside a segment the closest sample is highlighted,
   * favoring the earlier one on a tie. A stationary sample sequence has one
   * tick. The marks use world metres. At the exact drawn sample, its optional
   * authored route is a separate `trail/route` polyline.
   *
   * | Kind        | Label                       | Colour               |
   * | ----------- | --------------------------- | -------------------- |
   * | `trail`     | `trail`                     | Chocolate `d2691e`   |
   * | `trail/now` | `trail at the drawn second` | Dodger blue `1e90ff` |
   *
   * @param trails The trails, as `AutoMovieRenderInspection.sampleTrails`
   *   returns them.
   * @param seconds The drawn film second.
   * @returns Each available authored route for the drawn sample, its observed
   *   line and ticks, and the emphasized current tick.
   */
  export function markTrails(
    trails: readonly IAutoMovieInspectionTrail[],
    seconds: number,
  ): IAutoMovieMark[] {
    const marks: IAutoMovieMark[] = [];
    for (const trail of trails) {
      const path: string = trail.path === "" ? "trail" : `${trail.path}/trail`;
      let nearest: number = 0;
      trail.times.forEach((time: number, i: number): void => {
        if (Math.abs(time - seconds) < Math.abs(trail.times[nearest]! - seconds))
          nearest = i;
      });
      const route = trail.motion?.route;
      if (route !== undefined && trail.times[nearest] === seconds)
        marks.push({
          path: path + "/route",
          kind: "trail/route",
          label: ROUTE.label,
          color: ROUTE.color,
          shape: {
            type: "polyline",
            points: route.points.flatMap(({ x, y, z }) => [x, y, z]),
            closed: false,
          },
          flagged: false,
          anchor: null,
        });
      if (!trail.stationary)
        marks.push({
          path,
          kind: "trail",
          label: TRAIL.label,
          color: TRAIL.color,
          shape: { type: "polyline", points: trail.positions, closed: false },
          flagged: false,
          anchor: null,
        });
      marks.push({
        path,
        kind: "trail",
        label: TRAIL.label,
        color: TRAIL.color,
        shape: {
          type: "points",
          points: trail.stationary
            ? trail.positions.slice(0, 3)
            : trail.positions,
        },
        flagged: false,
        anchor: null,
      });
      if (
        seconds >= trail.times[0]! &&
        seconds <= trail.times[trail.times.length - 1]!
      )
        marks.push({
          path,
          kind: "trail/now",
          label: NOW.label,
          color: NOW.color,
          shape: {
            type: "points",
            points: trail.positions.slice(nearest * 3, nearest * 3 + 3),
          },
          flagged: false,
          anchor: null,
        });
    }
    return marks;
  }

  /**
   * Turn a built scene into the picture an inspection request asks for, in
   * place, and return the handle that keeps its shade and marks current and
   * puts the scene back.
   *
   * The applied scene is drawn by three.js like any other, so the inspector
   * page and the draw-only function show the same picture. In order:
   *
   * 1. **Kinds.** `listInspectionKindOptions` admits lifetime declarations,
   *    supplied kinds, and kinds the inspection measures under the request. A
   *    `marks` pattern that matches none throws and lists the available names.
   *    Matching supplied or measured marks provide the geometry to draw.
   * 2. **Measured marks.** Asked edges and defect kinds are measured on every
   *    drawn, visible mesh that `hide` does not leave out; batched meshes are
   *    not measured. Edges drawn over a surface show how its triangles follow
   *    the form, and with `surface` off they are drawn alone; no material is
   *    switched to wireframe. With `grid`, the asked `grid`, `grid/axis` and
   *    `grid/origin` kinds are measured on the floor rectangle: one mark per
   *    line, `grid/x<v>` or `grid/z<v>`, so a label reads its coordinate.
   * 3. **Selection.** Every drawn object and every mark of an asked kind has a
   *    path, and a mark's path extends the path of the object it belongs to, so
   *    one pattern selects, hides, labels and colours objects and marks alike:
   *    `parts=hero/torso/section/3` draws one curve. An object or a mark is
   *    selected when `parts` is empty or one of its patterns matches, and no
   *    `hide` pattern matches; a mark whose anchor object is invisible or
   *    matched by `hide` is left out too. A `parts`, `hide`, `label` or `color`
   *    pattern that matches no object, mark or kind throws before anything
   *    changes, so a mistyped name is not an empty picture.
   * 4. **Isolation.** Unselected objects, and every mesh when `surface` is off,
   *    are taken off all layers. A layer is tested per object, so the objects
   *    beneath an isolated one stay as they were selected, which hiding it
   *    would not allow.
   * 5. **Shade.** Surfaces are coloured by `shade`. The `outline` pass draws its
   *    shells around the selected meshes only. The `pose` pass draws the
   *    skeleton of the whole scene, since a bone is not a drawn object and has
   *    no path to select.
   * 6. **Colours and marks.** Meshes a `color` pattern matches take its colour as
   *    `AutoMovieRenderInspectionMaterial.colorObjects` draws it. Selected
   *    marks are drawn in their kind's colour, or the `color` a pattern gives
   *    the kind, or the flag colour when flagged, as lines `stroke` pixels wide
   *    and points three strokes across. Two kinds in one picture never share a
   *    colour, and no kind takes the flag colour or the active shade's surface
   *    colours; a clash throws naming both. With `xray` marks ignore depth.
   *    With `underlay`, the named image of `references` is laid on the floor as
   *    an unlit plane drawn over coplanar floor geometry. Two pins fix its
   *    metres per pixel and its turn in closed form from the texture's pixel
   *    size, with the first pin's pixel on its floor point; corners lay it
   *    unturned. The legend lists it with the resolved metres per pixel and
   *    turn. A name the references lack, a texture without pixels, and a corner
   *    rectangle whose aspect ratio differs from the image's by more than 1%
   *    throw before anything changes.
   * 7. **Section.** With `section`, the plane is given to every material in the
   *    scene, marks included. It cuts three.js's built-in materials, the guide
   *    passes and inspection shades, and the marks. A film's own shader
   *    material is cut only when its shader includes three.js's clipping
   *    chunks.
   *
   * The legend lists each drawn kind once with its number of marks, a flag
   * entry per kind with flagged marks, and under the faces shade the two
   * surface colours with the number of surfaces shaded. `selected` lists the
   * paths the request selected, and `labels` places the names the `label`
   * patterns ask for on a picture.
   *
   * A failure at any step undoes the steps before it and throws. An engine
   * refusal while measuring a mesh is rethrown naming the mesh's path.
   *
   * ```ts
   * const inspection = applyInspection({
   *   scene,
   *   request,
   *   marks: production.marks?.(2.4),
   * });
   * try {
   *   production.seek(2.4);
   *   inspection.update(production.marks?.(2.4));
   *   renderer.render(scene, camera);
   * } finally {
   *   inspection.restore();
   * }
   * ```
   */
  export function apply(
    props: IAutoMovieRenderApplyInspectionProps,
  ): IAutoMovieRenderInspectionHandle {
    const scene: THREE.Scene = props.scene;
    const request: IAutoMovieInspectionRequest = props.request;
    if (request.stroke <= 0)
      throw new Error(
        `Inspection stroke ${request.stroke} is not a positive width`,
      );

    // Kind admission includes names declared for frames outside the current one.
    const supplied: readonly IAutoMovieMark[] = props.marks ?? [];
    const defects: IAutoMovieMeshDefect.Kind[] = DEFECT_KINDS.filter(
      (kind: IAutoMovieMeshDefect.Kind): boolean =>
        kind !== "sliver" || request.sliver !== null,
    );
    const admitPaths: ReturnType<typeof admitInspectionPatterns> =
      admitInspectionPatterns(request, supplied, props.markKinds);
    function asks(kind: string): boolean {
      return request.marks.some((pattern: string): boolean =>
        matchInspectionPath(kind, pattern),
      );
    }

    // An object is matched by its inspection path or by its identity path, and a
    // path without an object, such as a mark's, by the identity its leading
    // object path gives it.
    const identities: IInspectionIdentities =
      readInspectionIdentities(scene);
    function identityOf(object: THREE.Object3D): string {
      return identities.objects.get(object)!;
    }
    function identify(path: string): string {
      return identifyInspectionPath(
        path,
        (prefix: string): string | undefined => identities.aliases.get(prefix),
      );
    }
    function hiddenAt(path: string, identity: string): boolean {
      return request.hide.some((pattern: string): boolean =>
        matchInspectionIdentity(path, identity, pattern),
      );
    }
    function hidden(path: string): boolean {
      return hiddenAt(path, identify(path));
    }

    // The underlay's image must exist, and its placement hold, before anything
    // is measured or changed.
    const underlayTexture: THREE.Texture | null =
      request.underlay === null
        ? null
        : (props.references?.[request.underlay.name] ?? null);
    if (request.underlay !== null && underlayTexture === null)
      throw new Error(
        `Inspection underlay "${request.underlay.name}" names no reference image of the subject; the references available are ${Object.keys(props.references ?? {}).join(", ") || "none"}`,
      );
    const underlayPlacement: IInspectionUnderlayPlacement | null =
      request.underlay === null || underlayTexture === null
        ? null
        : placeInspectionUnderlay(request.underlay, {
            width: underlayTexture.width,
            height: underlayTexture.height,
          });

    // Measured marks on every drawn, visible mesh the request does not hide, and
    // the floor grid, read before any state changes.
    const drawn: IAutoMovieRenderInspectionPath[] = AutoMovieRenderInspectionPath.list(
      scene,
    );
    const measuredMeshes: AutoMovieRenderInspectionGeometry.IMeasureMeshesResult =
      AutoMovieRenderInspectionGeometry.measureMeshes({
        drawn,
        defects,
        sliver: request.sliver,
        asks,
        hidden: (path: string, mesh: THREE.Mesh): boolean =>
          hiddenAt(path, identityOf(mesh)),
      });
    const meshes: AutoMovieRenderInspectionGeometry.IMeasureMeshesResult["meshes"] =
      measuredMeshes.meshes;
    // The grid is fixed in the scene root's frame, so its marks never move.
    const measured: IAutoMovieRenderInspectionMeasured[] =
      request.grid === null
        ? measuredMeshes.measured
        : [
            ...measuredMeshes.measured,
            {
              anchor: scene,
              marks: measureInspectionGrid(request.grid, asks),
              refresh: (): void => {},
            },
          ];

    admitPaths(drawn, measured, asks, identityOf, identify);
    function selectsAt(path: string, identity: string): boolean {
      return (
        (request.parts.length === 0 ||
          request.parts.some((pattern: string): boolean =>
            matchInspectionIdentity(path, identity, pattern),
          )) &&
        !hiddenAt(path, identity)
      );
    }
    function selects(path: string): boolean {
      return selectsAt(path, identify(path));
    }
    function selectsObject(path: string, object: THREE.Object3D): boolean {
      return selectsAt(path, identityOf(object));
    }
    const anchors: Map<string, THREE.Object3D> = new Map<
      string,
      THREE.Object3D
    >();
    scene.traverse((object: THREE.Object3D): void => {
      const path: string = AutoMovieRenderInspectionPath.pathOf({
        root: scene,
        object,
      });
      if (!anchors.has(path)) anchors.set(path, object);
    });

    // The supplied marks a picture draws, grouped by the object their frame belongs to.
    function choose(marks: readonly IAutoMovieMark[]): IChosen {
      return AutoMovieRenderInspectionMarks.choose({
        marks,
        asks,
        selects,
        hidden,
        anchors,
      });
    }
    const ownMarks: IAutoMovieMark[] = measured.flatMap(
      (set: IAutoMovieRenderInspectionMeasured): IAutoMovieMark[] =>
        set.marks.filter((mark: IAutoMovieMark): boolean => selects(mark.path)),
    );
    const reserved: IApplyInspectionReservedItem[] = [
      { use: "the flag", color: AutoMovieRenderInspectionPalette.flagged },
      ...(request.shade === "clay"
        ? [
            {
              use: "the clay shade",
              color: AutoMovieRenderInspectionPalette.clay,
            },
          ]
        : request.shade === "faces"
          ? [
              {
                use: "the front of a surface",
                color: AutoMovieRenderInspectionPalette.front,
              },
              {
                use: "the back of a surface",
                color: AutoMovieRenderInspectionPalette.back,
              },
            ]
          : []),
    ];
    const style: IApplyInspectionStyle = {
      stroke: request.stroke,
      xray: request.xray,
    };
    function paint(
      sets: Iterable<[THREE.Object3D | null, readonly IAutoMovieMark[]]>,
      kinds: ReadonlyMap<string, IApplyInspectionPaintKindsEntry>,
    ): IAutoMovieRenderInspectionMarkSet[] {
      return [...sets].map(
        ([anchor, marks]: [
          THREE.Object3D | null,
          readonly IAutoMovieMark[],
        ]): IAutoMovieRenderInspectionMarkSet => ({
          anchor,
          marks: marks.map(
            (mark: IAutoMovieMark): { mark: IAutoMovieMark; color: number } => ({
              mark,
              color: mark.flagged
                ? AutoMovieRenderInspectionPalette.flagged
                : kinds.get(mark.kind)!.color,
            }),
          ),
        }),
      );
    }
    const shownObjects: IAutoMovieRenderInspectionPath[] = drawn.filter(
      (entry: IAutoMovieRenderInspectionPath): boolean =>
        selectsObject(entry.path, entry.object),
    );
    const shownMeshes: AutoMovieRenderInspectionGeometry.IMeasuredMesh[] =
      meshes.filter(
        ({
          path,
          mesh,
        }: AutoMovieRenderInspectionGeometry.IMeasuredMesh): boolean =>
          selectsObject(path, mesh),
      );
    const objectPaths: string[] = [
      ...new Set<string>(
        shownObjects.map(
          (entry: IAutoMovieRenderInspectionPath): string => entry.path,
        ),
      ),
    ];
    const surfaces: IAutoMovieInspectionLegendEntry[] = surfaceLegend(
      request,
      shownMeshes.length,
    );

    const undo: (() => void)[] = [];
    try {
      // Isolation: off every layer, which leaves the objects beneath as selected.
      const masks: Map<THREE.Object3D, number> = new Map<
        THREE.Object3D,
        number
      >();
      undo.push((): void => {
        for (const [object, mask] of masks) object.layers.mask = mask;
      });
      for (const { path, object } of drawn)
        if (
          !selectsObject(path, object) ||
          (!request.surface && AutoMovieRenderThreeKind.isMesh(object))
        ) {
          masks.set(object, object.layers.mask);
          object.layers.mask = 0;
        }

      // Shade: the override owns its own failure, so the undo is recorded once it stands.
      const shade: IApplyInspectionShade = AutoMovieRenderInspection.applyShade(
        {
          scene,
          shade: request.shade,
        },
      );
      undo.push(shade.restore);

      // Colours: the meshes the request colours take their colour over the shade.
      if (request.color.length !== 0)
        undo.push(
          AutoMovieRenderInspectionMaterial.colorObjects({
            meshes: shownMeshes.map(
              ({
                path,
                mesh,
              }: AutoMovieRenderInspectionGeometry.IMeasuredMesh): AutoMovieRenderInspectionMaterial.IColorObjectsMesh => ({
                path,
                identity: identityOf(mesh),
                mesh,
              }),
            ),
            shade: request.shade,
            color: request.color,
          }),
        );

      // Marks: one group at the scene root holding the measured marks and the current supplied ones.
      const group: THREE.Group = new THREE.Group();
      scene.add(group);
      undo.push((): void => {
        scene.remove(group);
      });
      let current: IChosen = choose(supplied);
      let kinds: Map<string, IApplyInspectionKindsEntry> =
        resolveInspectionColors({
          marks: [...current.marks, ...ownMarks],
          reserved,
          recolor: request.color,
        });
      const own: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
        paint(
          measured.map(
            (
              set: IAutoMovieRenderInspectionMeasured,
            ): [THREE.Object3D, IAutoMovieMark[]] => [
              set.anchor,
              set.marks.filter((mark: IAutoMovieMark): boolean =>
                selects(mark.path),
              ),
            ],
          ),
          kinds,
        ),
        style,
      );
      undo.push(own.dispose);
      group.add(own.object);
      let overlay: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
        paint(current.sets, kinds),
        style,
      );
      undo.push((): void => overlay.dispose());
      group.add(overlay.object);

      // Underlay: the reference image on the floor, in the inspection's own group.
      if (
        request.underlay !== null &&
        underlayTexture !== null &&
        underlayPlacement !== null
      ) {
        const plane: IInspectionUnderlay = createInspectionUnderlay(
          request.underlay,
          underlayPlacement,
          underlayTexture,
        );
        undo.push(plane.dispose);
        group.add(plane.object);
      }

      // Section: the cut and the restore of the clipping state it borrows belong to the section owner.
      const renderer: IAutoMovieRenderSectionRenderer = props.renderer ?? {
        localClippingEnabled: false,
      };
      if (request.section !== null)
        undo.push(
          AutoMovieRenderInspection.applySection({
            scene,
            renderer,
            section: request.section,
          }),
        );

      // The legend and the selection are rewritten in place whenever the supplied marks change.
      const legend: IAutoMovieInspectionLegendEntry[] = [];
      const selected: string[] = [];
      function describe(): void {
        const marks: IAutoMovieMark[] = [...current.marks, ...ownMarks];
        legend.splice(
          0,
          legend.length,
          ...AutoMovieRenderInspectionMarks.mergeLegends([
            legendInspectionMarks(marks, kinds),
            surfaces,
            underlayLegend(request, underlayPlacement),
          ]),
        );
        selected.splice(
          0,
          selected.length,
          ...objectPaths,
          ...new Set<string>(
            marks.map((mark: IAutoMovieMark): string => mark.path),
          ),
        );
      }
      describe();

      let size: [number, number] | null = null;
      function update(marks?: readonly IAutoMovieMark[]): void {
        if (marks !== undefined) {
          // Check the new marks before the current ones are released.
          const next: IChosen = choose(marks);
          const nextKinds: Map<string, IApplyInspectionNextKindsEntry> =
            resolveInspectionColors({
              marks: [...next.marks, ...ownMarks],
              reserved,
              recolor: request.color,
            });
          const built: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
            paint(next.sets, nextKinds),
            style,
          );
          if (request.section !== null)
            applySectionPlanes({
              renderer,
              root: built.object,
              planes: [request.section],
            });
          if (size !== null) built.resize(size[0], size[1]);
          overlay.dispose();
          overlay = built;
          group.add(overlay.object);
          current = next;
          kinds = nextKinds;
          describe();
        }
        shade.update();
        scene.updateMatrixWorld();
        for (const set of measured) set.refresh();
        own.update();
        overlay.update();
      }
      update();

      // The drawn marks with the objects their frames belong to, for labels and focus.
      function placed(): IPlaced[] {
        return [
          ...[...current.sets].flatMap(
            ([anchor, marks]: [
              THREE.Object3D | null,
              IAutoMovieMark[],
            ]): IPlaced[] =>
              marks.map((mark: IAutoMovieMark): IPlaced => ({ mark, anchor })),
          ),
          ...measured.flatMap(
            (set: IAutoMovieRenderInspectionMeasured): IPlaced[] =>
              set.marks
                .filter((mark: IAutoMovieMark): boolean => selects(mark.path))
                .map(
                  (mark: IAutoMovieMark): IPlaced => ({
                    mark,
                    anchor: set.anchor,
                  }),
                ),
          ),
        ];
      }

      return {
        legend,
        selected,
        update,
        labels: (
          camera: THREE.Camera,
          width: number,
          height: number,
          scale: number,
        ): IAutoMovieInspectionLabelPlacement =>
          AutoMovieRenderInspection.placeLabels({
            boxes: AutoMovieRenderInspectionGeometry.measurePaths({
              objects: shownObjects,
              marks: placed(),
              choose: (path: string): boolean =>
                request.label.some((pattern: string): boolean =>
                  matchInspectionIdentity(path, identify(path), pattern),
                ),
            }),
            camera,
            width,
            height,
            scale,
          }),
        resize: (width: number, height: number): void => {
          if (width <= 0 || height <= 0)
            throw new Error(
              `Inspection target ${width} x ${height} is not a positive size`,
            );
          size = [width, height];
          own.resize(width, height);
          overlay.resize(width, height);
        },
        bounds: (
          focus?: IAutoMovieInspectionFocus | null,
        ): IAutoMovieRenderViewerSubjectBounds | null =>
          focus === undefined || focus === null
            ? AutoMovieRenderInspectionGeometry.measureBounds(scene)
            : AutoMovieRenderInspection.focus({
                focus,
                objects: shownObjects,
                marks: placed(),
              }),
        restore: AutoMovieRenderSceneRenderMode.restoreOnce((): void =>
          restoreRenderModeState([...undo].reverse()),
        ),
      };
    } catch (error) {
      return restoreRenderModeState([...undo].reverse(), { error });
    }
  }

  /**
   * Plan the drawn second and surrounding trail sample seconds in time order.
   * The request's positive finite reach and ticks per second are clipped to the
   * subject's finite running interval. A clipped request above 1,201 samples
   * rejects before any scene placement.
   */
  export function planTrailTimes(
    props: IAutoMoviePlanInspectionTrailTimesProps,
  ): number[] {
    const reach: number = props.request.reach;
    const ticks: number = props.request.ticks;
    if (props.durationSeconds <= 0)
      throw new Error(
        `Trail running time ${props.durationSeconds} is not a positive number of seconds`,
      );
    if (props.seconds < 0 || props.seconds > props.durationSeconds)
      throw new Error(
        `Trail second ${props.seconds} is outside the subject's ${props.durationSeconds} seconds`,
      );
    if (reach <= 0 || ticks <= 0)
      throw new Error(
        `Trail reach ${reach} and ticks ${ticks} are not positive numbers`,
      );

    // Offsets are whole tick counts; the small allowance keeps a reach that is an exact multiple of the interval.
    const before: number = Math.floor(
      Math.min(reach, props.seconds) * ticks + 1e-9,
    );
    const after: number = Math.floor(
      Math.min(reach, props.durationSeconds - props.seconds) * ticks + 1e-9,
    );
    if (before + after + 1 > MAXIMUM_INSPECTION_TRAIL_SAMPLES)
      throw new Error(
        `A trail can request at most ${MAXIMUM_INSPECTION_TRAIL_SAMPLES} samples`,
      );
    const times: number[] = [];
    for (let k: number = -before; k <= after; k++) {
      const time: number = k === 0 ? props.seconds : props.seconds + k / ticks;
      if (time >= 0 && time <= props.durationSeconds) times.push(time);
    }
    return times;
  }

  /** Explicit input for sequential scene-trail sampling. */
  export interface ISampleTrailsProps {
    /** The scene containing the built subject. */
    scene: THREE.Scene;
    /** Path pattern selecting the objects whose trails are sampled. */
    pattern: string;
    /** Film seconds, sorted by the sampler before seeking. */
    times: readonly number[];
    /** Places the subject at a film second and resolves when it can be read. */
    seek: (seconds: number) => Promise<void>;
  }

  /**
   * Sample world origins for the shallowest matching object paths. Await each
   * seek in time order and leave the scene at the final sample. Missing,
   * replaced or unmeasurable objects and changes in ancestor identity split
   * segments. A segment can describe stationary sampled origins. An empty or
   * invalid time set, more than 1,201 samples or 64 selected paths, an
   * unmatched path or a failed seek rejects.
   */
  export function sampleTrails(
    props: ISampleTrailsProps,
  ): Promise<IAutoMovieInspectionTrail[]> {
    return sampleInspectionTrails({
      scene: props.scene,
      patterns: [props.pattern],
      times: props.times,
      seek: async (seconds: number): Promise<null> => {
        await props.seek(seconds);
        return null;
      },
    });
  }

  /** Explicit input for projected inspection labels. */
  export interface IPlaceLabelsProps {
    /** Paths to label with their world-space bounds in metres. */
    boxes: readonly AutoMovieRenderInspection.ILabelBox[];
    /**
     * The camera used to draw the picture, with current world and projection
     * matrices.
     */
    camera: THREE.Camera;
    /** Picture width in pixels. */
    width: number;
    /** Picture height in pixels. */
    height: number;
    /** Size of one label font pixel in picture pixels. */
    scale: number;
  }

  /**
   * Admit projected labels in input order against the box each stamp paints.
   * Report labels behind the camera, outside the picture or overlapping an
   * earlier paint box as dropped. Width, height and scale are positive safe
   * integers. Returned coordinates identify the projected pixel anchors.
   */
  export function placeLabels(
    props: IPlaceInspectionLabelsProps,
  ): IAutoMovieInspectionLabelPlacement {
    for (const [name, value] of [
      ["width", props.width],
      ["height", props.height],
      ["scale", props.scale],
    ] as const)
      if (value <= 0)
        throw new Error(`Label ${name} ${value} is not a positive integer`);

    const labels: IAutoMovieInspectionLabel[] = [];
    const dropped: IAutoMovieInspectionDroppedLabel[] = [];
    const boxes: [number, number, number, number][] = [];
    const point: THREE.Vector3 = new THREE.Vector3();
    const eye: THREE.Vector3 = new THREE.Vector3();
    for (const box of props.boxes) {
      point.set(
        (box.min.x + box.max.x) / 2,
        (box.min.y + box.max.y) / 2,
        (box.min.z + box.max.z) / 2,
      );
      // A perspective division maps points behind the eye past the far plane,
      // so the view-space depth tells them apart before projecting.
      eye.copy(point).applyMatrix4(props.camera.matrixWorldInverse);
      point.project(props.camera);
      const x: number = ((point.x + 1) / 2) * props.width;
      const y: number = ((1 - point.y) / 2) * props.height;
      // The in-range tests are written positively so an anchor without a
      // number fails them and is dropped rather than painted.
      const reason: IAutoMovieInspectionDroppedLabel.Reason | null =
        AutoMovieRenderThreeKind.isPerspectiveCamera(props.camera) && eye.z >= 0
          ? "behind-camera"
          : point.z < -1 || point.z > 1
            ? "depth-clipped"
            : x < 0 || x >= props.width || y < 0 || y >= props.height
              ? "offscreen"
              : null;
      const label: IAutoMovieInspectionLabel = {
        path: box.path,
        text: box.path.split("/").at(-1) || "(root)",
        x:
          reason === null
            ? Math.min(props.width - 1, Math.round(x))
            : Math.round(x),
        y:
          reason === null
            ? Math.min(props.height - 1, Math.round(y))
            : Math.round(y),
      };
      if (reason !== null) {
        dropped.push({ ...label, reason });
        continue;
      }
      const paint: AutoMovieRenderPicture.ILabelBox = AutoMovieRenderPicture.labelBox(
        props,
        label.text,
        props.scale,
        label,
      );
      const area: [number, number, number, number] = [
        paint.left,
        paint.top,
        paint.left + paint.width,
        paint.top + paint.height,
      ];
      if (
        boxes.some(
          (kept: [number, number, number, number]): boolean =>
            area[0] < kept[2] &&
            kept[0] < area[2] &&
            area[1] < kept[3] &&
            kept[1] < area[3],
        )
      ) {
        dropped.push({ ...label, reason: "overlap" });
        continue;
      }
      boxes.push(area);
      labels.push(label);
    }
    return { labels, dropped };
  }

  /** One path to label and its world-space bounds. */
  export interface ILabelBox {
    /** The labelled object path. */
    path: string;
    /** The bounds' minimum corner, world metres. */
    min: IAutoMovieVector3;
    /** The bounds' maximum corner, world metres. */
    max: IAutoMovieVector3;
  }

  /** The settled scene, the camera a frame is drawn through and one point. */
  export interface IPickProps {
    /** The settled scene, before inspection overlays are installed. */
    scene: THREE.Scene;
    /** The camera the frame is drawn through, with current matrices. */
    camera: THREE.Camera;
    /** The point, as fractions of the frame from its top-left corner. */
    point: IAutoMovieInspectionPickPoint;
  }

  /**
   * Report every drawn surface under one point of a camera's frame, nearest
   * first, so a writer finds which node, bone or material causes a penetration
   * or an occlusion.
   *
   * The ray through the point runs from the near plane to the far plane over
   * every visible mesh on the camera's layers. Each mesh is read through its
   * own `getVertexPosition` and world matrix, so morph targets and linear or
   * dual-quaternion skinning give the posed surface the frame draws, and is
   * indexed by the engine's mesh ray caster. Transparent surfaces are reported
   * with `opaque` false and the ray continues through them and through opaque
   * ones alike; a triangle its material's side culls from the camera is not
   * drawn there and not reported. Hits are ordered by view depth, then path,
   * then triangle; a ray across a shared edge reports the mesh once. A skinned
   * mesh's hit names its dominant bone, the bone whose skin weights, blended
   * across the hit triangle, are largest there. Instanced and batched meshes
   * and materials that displace vertices on the GPU are listed in `skipped`.
   *
   * Call it on the settled scene before an inspection changes its materials or
   * layers, so the answer describes the delivered surfaces.
   *
   * @param props The scene, the camera and the point.
   * @returns The point, its ordered hits and the meshes it could not read.
   */
  export function pick(props: IPickProps): IAutoMovieInspectionPick {
    return pickInspection(props);
  }
}

interface IApplyInspectionSectionImplementationClippingEntry {
  planes: THREE.Plane[] | null;
  intersection: boolean;
}

interface IFocusInspectionBoxMin {
  x: number;
  y: number;
  z: number;
}

interface IFocusInspectionBoxMax {
  x: number;
  y: number;
  z: number;
}

interface IFocusInspectionBox {
  min: IFocusInspectionBoxMin;
  max: IFocusInspectionBoxMax;
}

type IObservation = Exclude<
  IAutoMoviePlacedContinuityTransformProps["observation"],
  undefined
>;

type IScheduleEntry =
  IAutoMovieRenderSelectPlacedChecksCustody["schedule"][number];

type IEnvelope = Pick<IAutoMovieRenderObservePlacedSceneCheck, "key" | "required" | "paths" | "observedContact">;

/*
 * The expected hand-relative frame at one film second; a sampled law is read
 * only for the second actually checked.
 */
function readGripExpected(
  value: IAutoMovieRenderSelectPlacedChecksGripWindow.Expected,
  seconds: number,
): IAutoMovieRigidTransform {
  return value.type === "static" ? value.transform : value.sample(seconds);
}

/*
 * Whether a half-open window owns the film second.
 */
function contains(window: IContainsWindow, seconds: number): boolean {
  return window.from <= seconds && seconds < window.to;
}

/*
 * The observer envelope of a rule at a film second, with its received evidence
 * when the producer has some.
 */
function envelope(
  rule: IAutoMovieRenderSelectPlacedChecksRule,
  seconds: number,
): IEnvelope {
  const observedContact: IAutoMovieRenderObservePlacedSceneCheck["observedContact"] = rule.contact?.(
    seconds,
  );
  return {
    key: rule.key,
    required: rule.required,
    ...(rule.paths === undefined ? {} : { paths: rule.paths }),
    ...(observedContact === undefined ? {} : { observedContact }),
  };
}

/*
 * The nearest declared holder carrying the prop, null when the prop hangs from
 * the scene without one, and undefined when the prop is not displayed beneath
 * the scene.
 */
function holderOf(
  scene: Object3D,
  custody: IAutoMovieRenderSelectPlacedChecksCustody,
): string | null | undefined {
  const names: Map<Object3D, string> = new Map(
    Object.entries(custody.holders).map(
      ([name, node]: [string, Object3D]): [Object3D, string] => [node, name],
    ),
  );
  for (
    let node: Object3D | null = custody.prop.parent;
    node !== null;
    node = node.parent
  ) {
    const name: string | undefined = names.get(node);
    if (name !== undefined) return name;
    if (node === scene) return null;
  }
  return undefined;
}

/*
 * A track's record check at the live shot clock and, after the first output
 * frame, its step from the previous output frame with source-time limits.
 */
function trackChecks(
  props: IAutoMovieRenderSelectPlacedChecksProps,
  continuity: IAutoMovieRenderSelectPlacedChecksContinuity,
  track: IAutoMovieRenderSelectPlacedChecksTrack,
): IAutoMovieRenderObservePlacedSceneCheck[] {
  const after: number = props.time.filmTime;
  const frame: number | undefined = props.time.outputFrame;
  const before: number =
    frame === undefined ? after - 1 / props.fps : (frame - 1) / props.fps;
  function classify(from: number): IAutoMovieClassifyPlaybackBoundary.IResult {
    return AutoMovieEnginePlayback.classifyAutoMoviePlaybackBoundary({
      sequence: continuity.sequence,
      timeline: continuity.timeline,
      before: from,
      after,
      ...(continuity.discontinuities === undefined
        ? {}
        : { discontinuities: continuity.discontinuities }),
    });
  }
  const base: IEnvelope = envelope(track, after);
  const live: IAutoMovieClassifyPlaybackBoundary.IResult = classify(after);
  const current: IObservation | null | undefined = !live.success
    ? undefined
    : track.observe(live.after.shot, live.after.seconds);
  if (current === null) return [];
  const checks: IAutoMovieRenderObservePlacedSceneCheck[] = [
    {
      ...base,
      input: {
        kind: "transform",
        path: track.path,
        ...(current === undefined ? {} : { observation: current }),
      },
    },
  ];
  const incoming: IAutoMovieTransform | undefined = admitted(
    current,
    track.path,
  );
  if (before < 0 || incoming === undefined) return checks;

  const edge: IAutoMovieClassifyPlaybackBoundary.IResult = classify(before);
  const step: ITrackChecksStep = {
    kind: "step",
    path: track.path,
  };
  if (!edge.success || edge.boundary !== "continuous")
    return [
      ...checks,
      {
        ...base,
        input: {
          ...step,
          boundary: edge.success ? edge.boundary : "unavailable",
        },
      },
    ];
  const previous: IObservation | null | undefined = track.observe(
    edge.before.shot,
    edge.before.seconds,
  );
  if (previous === null) return checks;
  const outgoing: IAutoMovieTransform | undefined = admitted(
    previous,
    track.path,
  );
  if (previous !== undefined && outgoing === undefined) return checks;
  const elapsed: number = Math.abs(edge.after.seconds - edge.before.seconds);
  const tolerance: ITrackChecksTolerance = track.tolerance ?? {
    distance: 0,
    angle: 0,
  };
  return [
    ...checks,
    {
      ...base,
      input: {
        ...step,
        boundary: "continuous",
        ...(outgoing === undefined
          ? {}
          : { before: { seconds: before, transform: outgoing } }),
        after: { seconds: after, transform: incoming },
        ...(track.maxSpeed === undefined
          ? {}
          : { maxDistance: track.maxSpeed * elapsed + tolerance.distance }),
        ...(track.maxAngularSpeed === undefined
          ? {}
          : {
              maxAngle: Math.min(
                Math.PI,
                track.maxAngularSpeed * elapsed + tolerance.angle,
              ),
            }),
      },
    },
  ];
}

/*
 * The record's transform when it is present and passes the canonical transform
 * admission, else undefined.
 */
function admitted(
  observation: IObservation | null | undefined,
  path: string,
): IAutoMovieTransform | undefined {
  if (observation?.kind !== "present") return undefined;
  const result: IAutoMoviePlacedContinuity.IResult =
    AutoMovieEngineCollision.measurePlacedContinuity({
      kind: "transform",
      path,
      observation,
    });
  return result.success && result.violations.length === 0
    ? observation.transform
    : undefined;
}

interface IContainsWindow {
  readonly from: number;
  readonly to: number;
}

interface ITrackChecksStep {
  readonly kind: "step";
  readonly path: string;
}

interface ITrackChecksTolerance {
  readonly distance: number;
  readonly angle: number;
}

type IInput = IAutoMovieRenderObservePlacedSceneCheck["input"];

type IIdentity = {
  readonly check: string;
  readonly key: string;
  readonly required: boolean;
  readonly paths?: readonly string[];
};

/*
 * The optional coverage row of a rule's received contact evidence at this
 * clock: checked when measured or confirmed absent under complete observation,
 * unsupported with the producer's reason when the pair was unobservable.
 */
function receivedCoverage(
  rule: IAutoMovieRenderObservePlacedSceneCheck,
  check: string,
  time: IAutoMovieInspectionDiagnostics.ITime | undefined,
): IAutoMovieInspectionDiagnostics.ICoverage | undefined {
  const touch: IAutoMovieRenderObservePlacedSceneCheck["observedContact"] =
    rule.observedContact;
  if (touch === undefined || touch.seconds !== time?.filmTime) return undefined;
  const identity: IIdentity = {
    check: RECEIVED_CHECK,
    key: `${check}:${rule.key}`,
    required: false,
    ...(rule.paths === undefined ? {} : { paths: rule.paths }),
  };
  return !touch.success
    ? { ...identity, success: false, type: "unsupported", reason: touch.reason }
    : { ...identity, success: true };
}

/*
 * The witness with the rule's received evidence at this clock: a zero contact
 * count when confirmed absent, the received separation when measured, and the
 * normal impulse when the measured pair touched with solver evidence.
 */
function withReceivedContact(
  witness: IAutoMovieInspectionDiagnostics.IWitness,
  rule: IAutoMovieRenderObservePlacedSceneCheck,
  time: IAutoMovieInspectionDiagnostics.ITime | undefined,
): IAutoMovieInspectionDiagnostics.IWitness {
  const touch: IAutoMovieRenderObservePlacedSceneCheck["observedContact"] =
    rule.observedContact;
  if (touch === undefined || touch.seconds !== time?.filmTime) return witness;
  if (touch.success && touch.type === "absent")
    return {
      ...witness,
      measurements: [
        ...(witness.measurements ?? []),
        { name: "received-contacts", value: 0, unit: "count" },
      ],
    };
  if (!touch.success || touch.type !== "measured") return witness;
  const received: IAutoMovieInspectionDiagnostics.IMeasurement[] = [
    { name: "received-separation", value: touch.separation, unit: "m" },
  ];
  if (touch.separation <= 0 && touch.impulse !== null && touch.impulse >= 0)
    received.push({
      name: "received-normal-impulse",
      value: touch.impulse,
      unit: "N s",
    });
  return {
    ...witness,
    measurements: [...(witness.measurements ?? []), ...received],
  };
}

/*
 * Append one confirmed finding per distinct violation of a rule, merging the
 * expectations of violations that share kind, path and severity, and ranking
 * each by the magnitude of the measure its path names.
 */
function appendViolations(
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  check: string,
  key: string,
  paths: readonly string[],
  violations: readonly IAutoMovieConstraintViolation[],
  witness: IAutoMovieInspectionDiagnostics.IWitness,
): void {
  if (violations.length === 0) return;
  const unique: Map<string, IAutoMovieConstraintViolation> = new Map();
  for (const violation of violations) {
    const identity: string = JSON.stringify([
      violation.kind,
      violation.path,
      violation.severity,
    ]);
    const prior: IAutoMovieConstraintViolation | undefined =
      unique.get(identity);
    unique.set(
      identity,
      prior === undefined || prior.expected === violation.expected
        ? violation
        : {
            ...violation,
            expected: `${prior.expected}. ${violation.expected}`,
          },
    );
  }
  for (const violation of unique.values()) {
    const measure: IAutoMovieInspectionDiagnostics.IMeasurement | undefined = witness.measurements?.find(
      ({ name }: IAutoMovieInspectionDiagnostics.IMeasurement): boolean =>
        violation.path.endsWith(`.${name}`),
    );
    findings.push({
      check,
      key,
      code: `${check}-${violation.kind}-${violation.severity}`,
      paths: [...new Set([...paths, violation.path])],
      category: violation.severity,
      confidence: "confirmed",
      message: violation.expected,
      witness:
        measure === undefined || typeof measure.value !== "number"
          ? witness
          : { ...witness, rank: Math.abs(measure.value) },
    });
  }
}

/*
 * Collect, search and witness one layer, then check its motion cells.
 */
function observeLayer(
  props: AutoMovieRenderInspection.IPlacedSceneCollisionProps,
  layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionLimits,
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  coverage: IAutoMovieInspectionDiagnostics.ICoverage[],
): void {
  const required: boolean = layer.required ?? false;
  const shotPath: string | undefined =
    layer.shotPath ??
    (props.layers.length === 1 ? props.time.shot?.path : undefined);
  function key(...parts: string[]): string {
    return JSON.stringify([layer.id, ...parts]);
  }
  function report(
    identity: string,
    status: "checked" | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
    reason: string,
    obligation: boolean = required,
    location?: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "paths" | "basis">,
  ): void {
    coverage.push(
      status === "checked"
        ? {
            check: "collision",
            key: identity,
            required: obligation,
            success: true,
            ...location,
          }
        : {
            check: "collision",
            key: identity,
            required: obligation,
            success: false,
            type: status,
            reason,
            ...location,
          },
    );
  }
  const collected: AutoMovieRenderInspectionGeometry.IResult =
    AutoMovieRenderInspectionGeometry.collectCollisionParts(layer, budget);
  let readSolid: IFindCollisionWitnessProps["solidOf"] | undefined;
  function solidOf(id: string): CollisionSolidResult {
    if (readSolid === undefined) {
      const byId: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
      for (const part of collected.parts) byId.set(part.id, part);
      readSolid = prepareCollisionSolidLookup(
        byId,
        collected.surfaces,
      );
    }
    return readSolid(id);
  }
  const result: IAutoMovieSceneCollision.IResult =
    AutoMovieEngineCollision.measureSceneCollision(
      {
        parts: collected.parts,
        geometry: props.geometry,
        seconds: layer.localSeconds,
        allowances: layer.allowances,
        refinement: props.refinement,
        maxComparisons: budget.comparisons,
      },
      collected.exclusions.size === 0 ? undefined : collected.exclusions,
    );
  budget.comparisons -= Object.values(result.compared).reduce(
    (a: number, b: number): number => a + b,
    0,
  );
  const layerLimit: string | undefined = collected.truncated
    ? "part-limit"
    : collected.boundsDeferred
      ? COLLISION_BOUND_BUDGET_REASON
      : result.budgetExhausted
        ? "comparison-limit"
        : undefined;
  report(
    key("layer"),
    layerLimit === undefined ? "checked" : "deferred",
    layerLimit ?? "",
  );
  for (const id of result.unboundedParts) {
    const reason: string = collected.reasons.get(id) ?? "no-displayed-geometry";
    report(
      key("part", id),
      reason === COLLISION_BOUND_BUDGET_REASON
        ? "deferred"
        : "unsupported",
      reason,
      required,
      { paths: [id], basis: "static" },
    );
  }
  for (const id of result.proxyParts)
    report(
      key("part", id, "proxy"),
      "deferred",
      "proxy-geometry-only",
      required,
      { paths: [id], basis: "static" },
    );
  for (const group of result.internalGroups)
    report(key("group", group.kind, group.id), "excluded", group.kind);
  for (const body of collected.bodies)
    report(key("body", body), "excluded", "jointed-body");
  for (const pair of result.unavailablePairs)
    report(
      key("frame", pair.first, pair.second),
      "deferred",
      "native-query-unavailable",
      required,
      { paths: [pair.first, pair.second], basis: "static" },
    );
  for (const hit of result.findings) {
    const paths = [hit.first, hit.second];
    const identity: string = key("frame", ...paths);
    const location = { paths, basis: "static" as const };
    const outcome: CollisionHitResolution = resolveCollisionHit({
      hit,
      surfaces: collected.surfaces,
      solidOf,
      allowances: layer.allowances ?? [],
      seconds: layer.localSeconds,
      give: readCollisionAllowance(collected, hit.first, hit.second),
      budget,
    });
    if (outcome.success && outcome.type === "permitted") {
      report(
        identity,
        "excluded",
        "named-contact-allowance",
        required,
        location,
      );
      continue;
    }
    if (outcome.success && outcome.type === "clear") {
      report(identity, "checked", "", required, location);
      continue;
    }
    const confirmed: boolean = outcome.success && outcome.type === "witness";
    report(
      identity,
      confirmed ? "checked" : "deferred",
      !outcome.success && outcome.type === "budget"
        ? "surface-witness-limit"
        : hit.basis === "displayed"
          ? "surface-witness-incomplete"
          : `${hit.basis}-geometry-without-solid`,
      required,
      location,
    );
    const separation: number | null =
      outcome.success && outcome.type === "witness"
        ? outcome.separation
        : hit.separation;
    const point: IAutoMovieVector3 | null =
      outcome.success && outcome.type === "witness" ? outcome.point : hit.point;
    if (confirmed || separation === null || separation < 0)
      findings.push(
        createCollisionFinding(
          identity,
          paths,
          "frame",
          confirmed,
          separation,
          hit.allowance ?? 0,
          point,
          {
            time: {
              filmTime: props.time.filmTime,
              outputFrame: props.time.outputFrame,
              ...(shotPath === undefined
                ? {}
                : { shot: { path: shotPath, time: layer.localSeconds } }),
            },
          },
        ),
      );
  }
  observeSweptCollision({
    sweeps: layer.sweeps,
    allowances: layer.allowances ?? [],
    parts: collected.parts,
    exclusions: collected.exclusions,
    give: (first: string, second: string): number =>
      readCollisionAllowance(collected, first, second),
    budget,
    key,
    report,
    findings,
    ...(shotPath === undefined ? {} : { shotPath }),
  });
}

/*
 * One placed instant: the collected parts and their memoized solids per layer.
 */
interface IInstant {
  readonly seconds: number;
  readonly layers: ReadonlyMap<string, ILayerState>;
}

/*
 * One layer at one placed instant.
 */
interface ILayerState {
  readonly seconds: number;
  readonly layerId: string;
  readonly localSeconds: number;
  readonly allowances: readonly IAutoMovieSceneCollision.IAllowance[] | undefined;
  readonly collected: AutoMovieRenderInspectionGeometry.IResult;
  readonly parts: ReadonlyMap<string, IAutoMovieSceneCollision.IPart>;
  readonly motion: ReadonlyMap<string, ICollisionMotionPose>;
  readonly solidOf: IFindCollisionWitnessProps["solidOf"];
  readonly geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;
}

/*
 * Result of bisecting one pair's span.
 */
type IOutcome = IClearCollisionCheck | ICollisionCheckLimit | ICollisionCheckWitness;

interface ICollisionCheckWitness {
  kind: "witness";
  seconds: number;
  from: number;
  to: number;
  point: IAutoMovieVector3;
  separation: number;
}

interface IClearCollisionCheck {
  kind: "clear";
}

interface ICollisionCheckLimit {
  kind: "limit";
  reason: string;
}

/*
 * Collect every layer at this placement and record feature poses for a swept
 * search.
 */
function readInstant(
  seconds: number,
  layers: readonly AutoMovieRenderInspection.IPlacedSceneCollisionMotionLayer[],
  budget: IReadInstantBudget,
  geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">,
  readMotion: boolean,
): IInstant {
  const states: Map<string, ILayerState> = new Map();
  for (const layer of layers) {
    const collected: AutoMovieRenderInspectionGeometry.IResult =
      AutoMovieRenderInspectionGeometry.collectCollisionParts(layer, budget);
    const parts: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
    const motion: Map<string, ICollisionMotionPose> = new Map();
    for (const part of collected.parts) {
      parts.set(part.id, part);
      if (readMotion) {
        const pose: ICollisionMotionPose | null = readCollisionMotion(
          part,
        );
        if (pose !== null) motion.set(part.id, pose);
      }
    }
    states.set(layer.id, {
      seconds,
      layerId: layer.id,
      localSeconds: layer.localSeconds,
      allowances: layer.allowances,
      geometry,
      collected,
      parts,
      motion,
      solidOf: prepareCollisionSolidLookup(
        parts,
        collected.surfaces,
      ),
    });
  }
  return { seconds, layers: states };
}

/*
 * External pairs whose motion over the span can carry one through the other:
 * moving more than half the thinner part's thickness, with overlapping swept
 * bounds. A pair inside one managed group, or one a jointed body declares
 * never colliding (`collectCollisionParts`' `exclusions`), is not external.
 * Visit pairs in sorted X order and charge every attempted comparison before
 * testing it. Stop at the first unaffordable visit.
 */
function* candidates(
  first: ILayerState,
  last: ILayerState,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits,
): Generator<readonly [string, string] | "budget", void> {
  const swept: ICandidatesSweptItem[] = [];
  for (const [id, end] of last.motion) {
    const begin: ICollisionMotionPose | undefined = first.motion.get(id);
    if (begin === undefined) continue;
    const group: IAutoMovieSceneCollision.IGroup | undefined = last.parts.get(
      id,
    )?.group;
    const moved: number = measureCollisionDisplacement(begin, end);
    swept.push({
      id,
      box: boundSweptCollision(begin, end, moved),
      moved,
      thickness: end.thickness,
      ...(group === undefined ? {} : { group: `${group.kind}:${group.id}` }),
    });
  }
  swept.sort((x, y): number => x.box.min.x - y.box.min.x);
  for (let i: number = 0; i < swept.length; ++i)
    for (let j: number = i + 1; j < swept.length; ++j) {
      if (budget.comparisons < 1) {
        yield "budget";
        return;
      }
      --budget.comparisons;
      const a = swept[i]!;
      const b = swept[j]!;
      if (b.box.min.x > a.box.max.x) break;
      if (a.group !== undefined && a.group === b.group) continue;
      if (last.collected.exclusions.get(a.id)?.has(b.id) === true) continue;
      if (!AutoMovieEngineGeometry.subjectBoxesOverlap(a.box, b.box)) continue;
      if (a.moved + b.moved < Math.min(a.thickness, b.thickness) / 2) continue;
      yield a.id < b.id ? [a.id, b.id] : [b.id, a.id];
    }
}

/*
 * Bisect a pair's span at placed instants until a witness, clearance or a
 * limit.
 */
function bisect(pair: IBisectPair, from: number, to: number): IOutcome {
  const spans: IBisectSpan[] = [{ from, to, depth: 0 }];
  while (spans.length !== 0) {
    const span = spans.shift()!;
    const begin: IInstant | "budget" = pair.at(span.from);
    const end: IInstant | "budget" = pair.at(span.to);
    if (begin === "budget" || end === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    if (!needsSplit(pair, begin, end)) continue;
    // A span still moving at the depth limit is unproven: it is reported as
    // deferred coverage, never as clear, so the resolution and every interval
    // it leaves open are stated.
    if (span.depth >= pair.depth)
      return { kind: "limit", reason: "motion-subdivision-limit" };
    const middle: number = (span.from + span.to) / 2;
    if (middle <= span.from || middle >= span.to) continue;
    const placed: IInstant | "budget" = pair.at(middle);
    if (placed === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const state: ILayerState | undefined = placed.layers.get(pair.id);
    if (state !== undefined) {
      const found: IAtOutcome = witnessAt(
        state,
        pair.a,
        pair.b,
        pair.budget,
        pair.exact,
      );
      if (found.kind === "limit") return found;
      if (found.kind === "witness")
        return { ...found, seconds: middle, from: span.from, to: span.to };
    }
    spans.push(
      { from: span.from, to: middle, depth: span.depth + 1 },
      { from: middle, to: span.to, depth: span.depth + 1 },
    );
  }
  return { kind: "clear" };
}

/*
 * Whether the pair's motion over a span can still hide a crossing.
 */
function needsSplit(
  pair: INeedsSplitPair,
  begin: IInstant,
  end: IInstant,
): boolean {
  const first: ILayerState | undefined = begin.layers.get(pair.id);
  const last: ILayerState | undefined = end.layers.get(pair.id);
  const a0 = first?.motion.get(pair.a);
  const a1 = last?.motion.get(pair.a);
  const b0 = first?.motion.get(pair.b);
  const b1 = last?.motion.get(pair.b);
  if (!a0 || !a1 || !b0 || !b1) return false;
  const aMoved: number = measureCollisionDisplacement(a0, a1);
  const bMoved: number = measureCollisionDisplacement(b0, b1);
  return (
    aMoved + bMoved >= Math.min(a1.thickness, b1.thickness) / 2 &&
    AutoMovieEngineGeometry.subjectBoxesOverlap(
      boundSweptCollision(a0, a1, aMoved),
      boundSweptCollision(b0, b1, bMoved),
    )
  );
}

/* The outcome of resolving one pair at its actual placed instant. */
type IAtOutcome =
  | IClearPlacedCollision
  | IPlacedCollisionLimit
  | IPlacedCollisionWitness;

interface IPlacedCollisionWitness {
  kind: "witness";
  point: IAutoMovieVector3;
  separation: number;
}

interface IClearPlacedCollision {
  kind: "clear";
}

interface IPlacedCollisionLimit {
  kind: "limit";
  reason: string;
}

/* Resolve the saved broad pair, replaying only when it needs a drawn surface. */
function witnessAt(
  state: ILayerState,
  a: string,
  b: string,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits,
  exact: (state: ILayerState) => ILayerState | "budget" | undefined,
): IAtOutcome {
  const first: IAutoMovieSceneCollision.IPart | undefined = state.parts.get(a);
  const second: IAutoMovieSceneCollision.IPart | undefined = state.parts.get(b);
  if (first === undefined || second === undefined || state.collected.truncated)
    return { kind: "limit", reason: "motion-part-unavailable" };
  if (
    state.collected.reasons.get(a) === COLLISION_BOUND_BUDGET_REASON ||
    state.collected.reasons.get(b) === COLLISION_BOUND_BUDGET_REASON
  )
    return { kind: "limit", reason: "motion-posed-vertex-limit" };
  const result: IAutoMovieSceneCollision.IResult =
    AutoMovieEngineCollision.measureSceneCollision({
      parts: [first, second],
      geometry: state.geometry,
      seconds: state.localSeconds,
      allowances: state.allowances,
      maxComparisons: Math.min(budget.comparisons, 16),
    });
  budget.comparisons -= Object.values(result.compared).reduce(
    (x: number, y: number): number => x + y,
    0,
  );
  for (const hit of result.findings) {
    // A drawn surface is read at the state's instant: from its snapshot when
    // both parts' surfaces were taken at collection, else from the scene
    // placed there again.
    if (
      (hit.status === "proxy" ||
        (hit.status === "candidate" && hit.basis !== "displayed")) &&
      !(snapshot(state, a) && snapshot(state, b))
    ) {
      const replay: ILayerState | "budget" | undefined = exact(state);
      if (replay === "budget")
        return { kind: "limit", reason: "motion-placement-limit" };
      if (replay === undefined)
        return { kind: "limit", reason: "motion-layer-unavailable" };
      // Rebind IDs against the replayed graph; a seek may replace a mesh or a layer root.
      if (replay !== state) return witnessAt(replay, a, b, budget, exact);
    }
    const outcome: CollisionHitResolution = resolveCollisionHit({
      hit,
      surfaces: state.collected.surfaces,
      solidOf: state.solidOf,
      allowances: state.allowances ?? [],
      seconds: state.localSeconds,
      give: readCollisionAllowance(state.collected, a, b),
      budget,
    });
    if (outcome.success && outcome.type === "witness")
      return {
        kind: "witness",
        point: outcome.point,
        separation: outcome.separation,
      };
    if (!outcome.success && outcome.type === "budget")
      return { kind: "limit", reason: "motion-surface-witness-limit" };
    if (!outcome.success && outcome.type === "incomplete")
      return { kind: "limit", reason: "motion-surface-witness-incomplete" };
  }
  return result.budgetExhausted || result.unavailablePairs.length !== 0
    ? {
        kind: "limit",
        reason: result.budgetExhausted
          ? "motion-comparison-limit"
          : "motion-pair-unavailable",
      }
    : { kind: "clear" };
}

/*
 * Whether a part's drawn surface reads the same at any later placement: it has
 * none, or its surface was snapshotted at collection
 * (`ICollisionPartSurface.snapshot`).
 */
function snapshot(state: ILayerState, part: string): boolean {
  const surface: ICollisionPartSurface | undefined =
    state.collected.surfaces.get(part);
  return surface === undefined || surface.snapshot === true;
}

interface IReadInstantBudget {
  posedVertices: number;
  parts?: number;
}

interface ICandidatesSweptItem {
  id: string;
  box: IAutoMovieSubjectBox;
  moved: number;
  thickness: number;
  group?: string;
}

interface IBisectPair {
  id: string;
  a: string;
  b: string;
  at: (seconds: number) => IInstant | "budget";
  exact: (state: ILayerState) => ILayerState | "budget" | undefined;
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits;
  depth: number;
}

interface IBisectSpan {
  from: number;
  to: number;
  depth: number;
}

interface INeedsSplitPair {
  id: string;
  a: string;
  b: string;
}

interface ITrail {
  readonly label: string;
  readonly color: number;
}

interface INow {
  readonly label: string;
  readonly color: number;
}

interface IRoute {
  readonly label: string;
  readonly color: number;
}

/*
 * Supplied marks a picture draws, and the same marks grouped by the object
 * their frame belongs to, `null` for world space.
 */
interface IChosen {
  /*
   * The marks drawn, in the order supplied.
   */
  marks: IAutoMovieMark[];

  /*
   * The same marks by anchor.
   */
  sets: Map<THREE.Object3D | null, IAutoMovieMark[]>;
}

/*
 * A drawn mark with the object its frame belongs to, `null` for world space.
 */
interface IPlaced {
  /*
   * The mark.
   */
  mark: IAutoMovieMark;

  /*
   * Its anchor.
   */
  anchor: THREE.Object3D | null;
}

/*
 * The two surface colours of the faces shade with the number of surfaces
 * shaded, or nothing under any other shade or with surfaces off.
 */
function surfaceLegend(
  request: IAutoMovieInspectionRequest,
  count: number,
): IAutoMovieInspectionLegendEntry[] {
  if (request.shade !== "faces" || !request.surface || count === 0) return [];
  return [
    {
      label: "surface front",
      color: AutoMovieRenderInspectionPalette.front,
      count,
    },
    {
      label: "surface back",
      color: AutoMovieRenderInspectionPalette.back,
      count,
    },
  ];
}

/*
 * The underlay's legend entry, which reads its calibration back from the still:
 * its metres per pixel and its turn from x toward z in the top view, so a
 * misread scale bar or a turned plan shows as numbers. It carries the plain
 * white the unlit plane multiplies the image by.
 */
function underlayLegend(
  request: IAutoMovieInspectionRequest,
  placement: IInspectionUnderlayPlacement | null,
): IAutoMovieInspectionLegendEntry[] {
  if (request.underlay === null || placement === null) return [];
  const degrees: number = Number(
    ((placement.turn * 180) / Math.PI).toPrecision(6),
  );
  return [
    {
      label: `underlay ${request.underlay.name} at ${Number(placement.metresPerPixel.toPrecision(6))} m per pixel, turned ${degrees} degrees`,
      color: 0xffffff,
      count: 1,
    },
  ];
}

interface IApplyInspectionReservedItem {
  use: string;
  color: number;
}

interface IApplyInspectionStyle {
  stroke: number;
  xray: boolean;
}

interface IApplyInspectionPaintKindsEntry {
  color: number;
}

interface IApplyInspectionShade {
  update: () => void;
  restore: () => void;
}

interface IApplyInspectionKindsEntry {
  label: string;
  color: number;
}

interface IApplyInspectionNextKindsEntry {
  label: string;
  color: number;
}

interface IPlaceInspectionLabelsPropsBox {
  path: string;
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

interface IPlaceInspectionLabelsProps {
  /*
   * What to label: each path with its world box in metres.
   */
  boxes: readonly IPlaceInspectionLabelsPropsBox[];

  /*
   * The camera the picture is drawn through.
   */
  camera: THREE.Camera;

  /*
   * Picture width in pixels.
   */
  width: number;

  /*
   * Picture height in pixels.
   */
  height: number;

  /*
   * Size of one font pixel of the stamp, in picture pixels.
   */
  scale: number;
}
