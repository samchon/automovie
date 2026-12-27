import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IOpenScope } from "../../internal/diagnostic-overlays/IOpenScope";
import { chooseInspectionMarks } from "../../internal/diagnostic-overlays/chooseInspectionMarks";
import { createInspectionMarkCoverageKey } from "../../internal/diagnostic-overlays/createInspectionMarkCoverageKey";
import { extendInspectionEpisodes } from "../../internal/diagnostic-overlays/extendInspectionEpisodes";
import { mergeInspectionLegends } from "../../internal/diagnostic-overlays/mergeInspectionLegends";
import { reduceInspectionEpisodes } from "../../internal/diagnostic-overlays/reduceInspectionEpisodes";
import { selectInspectionDiagnostics } from "../../internal/diagnostic-overlays/selectInspectionDiagnostics";
import { sameInspectionShotClock } from "../../internal/inspection-identity/sameInspectionShotClock";

/** Public operations for Auto Movie Render Inspection Marks. */
export namespace AutoMovieRenderInspectionMarks {
  /**
   * Identify the diagnostic obligation of a coverage row or finding.
   *
   * Equal keys mean equal `check` and `key` strings. Separator characters in
   * either field cannot make two different pairs collide.
   */
  export function coverageKey(
    row: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "check" | "key">,
  ): string {
    return createInspectionMarkCoverageKey(row);
  }

  /** Named input and result contracts for choosing drawn inspection marks. */
  /** Inputs that select supplied marks and resolve their anchors. */
  export interface IChooseProps {
    /** The supplied marks. */
    marks: readonly IAutoMovieMark[];
    /** Whether a kind is asked. */
    asks: (kind: string) => boolean;
    /** Whether a path is selected. */
    selects: (path: string) => boolean;
    /** Whether a path is left out by `hide`. */
    hidden: (path: string) => boolean;
    /** The first scene object at each path. */
    anchors: ReadonlyMap<string, THREE.Object3D>;
  }

  /** Marks selected for drawing, grouped by their anchor object. */
  export interface IChooseResult {
    /** The selected marks in their original order. */
    marks: IAutoMovieMark[];
    /** The selected marks grouped by anchor, with null for world space. */
    sets: Map<THREE.Object3D | null, IAutoMovieMark[]>;
    /** Asked and selected marks whose anchor no scene object is, which are not drawn. */
    unplaced: IAutoMovieMark[];
  }

  /**
   * Choose the supplied marks one picture draws, and group them by the scene
   * object their frame belongs to.
   *
   * A mark is drawn when its kind is asked, its path is selected, and its
   * anchor, if it has one, is visible with its ancestors and not left out by
   * `hide`. Anchors are found by path among `anchors`, the first scene object
   * at each path, and `null` stands for world space. Marks keep their order
   * within each group.
   *
   * A mark that follows a path no scene object has is not drawn and is listed as
   * unplaced.
   */
  export function choose(
    props: AutoMovieRenderInspectionMarks.IChooseProps,
  ): AutoMovieRenderInspectionMarks.IChooseResult {
    return chooseInspectionMarks(props);
  }

  /**
   * Join legends into one, adding the counts of entries that share a label and
   * keeping the order in which labels first appear.
   *
   * Entries that share a label and differ in colour throw, because one label
   * then names two different marks.
   */
  export function mergeLegends(
    legends: readonly (readonly IAutoMovieInspectionLegendEntry[])[],
  ): IAutoMovieInspectionLegendEntry[] {
    return mergeInspectionLegends(legends);
  }

  /** Source diagnostics and optional filters for a selected display. */
  export interface ISelectDiagnosticsProps {
    /** Complete observations obtained from the placed or retained source. */
    readonly observations: IAutoMovieInspectionDiagnostics.IObservations;
    /**
     * Canonical roots of the entities being inspected. A row must name every
     * supplied root or a descendant of it. An empty list matches all paths.
     */
    readonly paths: readonly string[];
    /** Limit results to this source occurrence when supplied. */
    readonly scope?: string;
    /** Limit results to the checker with this exact name when supplied. */
    readonly check?: string;
    /** Limit results to this exact checker-owned obligation key when supplied. */
    readonly key?: string;
  }

  /** One selected source coverage range and its observed classification. */
  export interface ISelectedCoverage {
    /** Original range and checker policy, including the retained reason. */
    readonly range: IAutoMovieInspectionDiagnostics.ICoverageRange;
    /**
     * The recorded outcome. A checked row says whether the supplied
     * observations also contain a matching finding for its scoped obligation.
     */
    readonly status:
      | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"]
      | "checked-clear"
      | "checked-with-findings";
  }

  /** Original records matched for display, with source totals. */
  export interface ISelectedDiagnostics {
    /**
     * Matching coverage ranges. Empty means the selection has no recorded
     * coverage.
     */
    readonly coverage: readonly ISelectedCoverage[];
    /** Matching original episodes and their exact first and worst witnesses. */
    readonly episodes: readonly IAutoMovieInspectionDiagnostics.IEpisode[];
    /** Count of coverage ranges before applying the selection. */
    readonly totalCoverage: number;
    /** Count of finding episodes before applying the selection. */
    readonly totalEpisodes: number;
  }

  /**
   * Select the original coverage and findings for named scene paths. Select
   * each path root on an exact segment boundary. A path query includes only
   * coverage the producer addressed. Layer-wide and older unlocated coverage
   * can be read by their checker and key without path selection.
   *
   * This reads retained facts. A checked-clear row means the input has a
   * checked result with no matched finding for that obligation in that scope.
   * The function does not fill time gaps or change the source audit.
   */
  export function selectDiagnostics(
    props: AutoMovieRenderInspectionMarks.ISelectDiagnosticsProps,
  ): AutoMovieRenderInspectionMarks.ISelectedDiagnostics {
    return selectInspectionDiagnostics(props);
  }

  /**
   * Group ordered scene observations into episodes and coalesce their coverage.
   *
   * A repeat of the same scoped sample must carry the same serialized packet.
   * It counts once, even when several capture cells draw it. Only consecutive
   * output indices within one continuity occurrence can extend a range.
   *
   * @param packets Packets in nondecreasing film time for one inspection run.
   *   The producers supply every expected obligation within the visited
   *   samples.
   * @param expectedOutputFrames Size of the zero-based delivery frame schedule
   *   when the run must cover it. Sparse capture can omit it.
   * @returns The first and worst witnesses, observed coverage ranges and
   *   independent delivery gate facts.
   */
  export function reduceEpisodes(
    packets: Iterable<IAutoMovieInspectionDiagnostics>,
    expectedOutputFrames?: number,
  ): IAutoMovieInspectionDiagnostics.IAudit {
    return reduceInspectionEpisodes(packets, expectedOutputFrames);
  }

  /**
   * What a next sample needs to go on with the episodes of an earlier one.
   * `found` lists the episode of each finding of the latest sample, in the order
   * of its findings.
   */
  export type IOpenEpisodes = Readonly<IOpenScope>;

  /**
   * Join one more sample to the episodes that an earlier one left open, by the
   * same law as {@link reduceEpisodes}.
   *
   * This is for a caller that shows its samples as they come and decides itself
   * what leads from one to the next. An episode that goes on is the same object
   * in both answers, with its end, its worst witness and its count advanced. An
   * episode of `previous` that the answer lacks has ended.
   *
   * @param packet What was observed at the sample.
   * @param previous The answer for the sample that this one continues, or
   *   undefined where nothing leads here.
   */
  export function extendEpisodes(
    packet: IAutoMovieInspectionDiagnostics,
    previous: IOpenEpisodes | undefined,
  ): IOpenEpisodes {
    return extendInspectionEpisodes(packet, previous);
  }

  /**
   * Compare two inspection timestamps to determine whether they belong to the
   * same continuous source shot occurrence (matching shot path and shot-local
   * origin on the film clock).
   */
  export function sameShotClock(
    left: IAutoMovieInspectionDiagnostics.ITime,
    right: IAutoMovieInspectionDiagnostics.ITime,
  ): boolean {
    return sameInspectionShotClock(left, right);
  }
}
