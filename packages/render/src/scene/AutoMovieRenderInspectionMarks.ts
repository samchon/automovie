import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
} from "@automovie/interface";
import type * as THREE from "three";

import { AutoMovieRenderDelivery } from "../delivery/AutoMovieRenderDelivery";
import { compareInspectionFindings } from "./inspection/internal/compareInspectionFindings";
import { sameInspectionShotClock } from "./inspection/internal/sameInspectionShotClock";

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
    return JSON.stringify([row.check, row.key]);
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
   * It throws naming the mark and the anchor when a mark follows a path no
   * scene object has.
   */
  export function choose(
    props: AutoMovieRenderInspectionMarks.IChooseProps,
  ): AutoMovieRenderInspectionMarks.IChooseResult {
    const marks: IAutoMovieMark[] = [];
    const sets: Map<THREE.Object3D | null, IAutoMovieMark[]> = new Map<
      THREE.Object3D | null,
      IAutoMovieMark[]
    >();
    for (const mark of props.marks) {
      if (!props.asks(mark.kind) || !props.selects(mark.path)) continue;
      let anchor: THREE.Object3D | null = null;
      if (mark.anchor !== null) {
        anchor = props.anchors.get(mark.anchor) ?? null;
        if (anchor === null)
          throw new Error(
            `Mark "${mark.path}" follows "${mark.anchor}", which no object of the scene is`,
          );
        if (!shown(anchor) || props.hidden(mark.anchor)) continue;
      }
      marks.push(mark);
      const set: IAutoMovieMark[] = sets.get(anchor) ?? [];
      set.push(mark);
      sets.set(anchor, set);
    }
    return { marks, sets };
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
    const merged: Map<string, IAutoMovieInspectionLegendEntry> = new Map<
      string,
      IAutoMovieInspectionLegendEntry
    >();
    for (const legend of legends)
      for (const entry of legend) {
        const known: IAutoMovieInspectionLegendEntry | undefined = merged.get(
          entry.label,
        );
        if (known === undefined) merged.set(entry.label, { ...entry });
        else if (known.color !== entry.color)
          throw new Error(
            `Legend label "${entry.label}" is given two colours, ${known.color.toString(16)} and ${entry.color.toString(16)}`,
          );
        else known.count += entry.count;
      }
    return [...merged.values()];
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
    const { observations, paths, scope, check, key } = props;
    function selects(owned: readonly string[]): boolean {
      return paths.every((path) =>
        owned.some(
          (candidate) =>
            candidate === path ||
            candidate.startsWith(path + "/") ||
            candidate.startsWith(path + ".children["),
        ),
      );
    }
    function matches(
      owner: string,
      row: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "check" | "key">,
    ): boolean {
      return (
        (scope === undefined || scope === owner) &&
        (check === undefined || check === row.check) &&
        (key === undefined || key === row.key)
      );
    }
    const episodes: readonly IAutoMovieInspectionDiagnostics.IEpisode[] =
      observations.episodes.filter(
        (episode) =>
          matches(episode.scope, episode.first.finding) &&
          selects(episode.first.finding.paths),
      );
    function address(
      owner: string,
      row: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "check" | "key">,
    ): string {
      return JSON.stringify([owner, row.check, row.key]);
    }
    const byFinding: Map<string, IAutoMovieInspectionDiagnostics.IEpisode[]> = new Map();
    for (const episode of observations.episodes) {
      const identity = address(episode.scope, episode.first.finding);
      const previous = byFinding.get(identity);
      if (previous === undefined) byFinding.set(identity, [episode]);
      else previous.push(episode);
    }
    const coverage: AutoMovieRenderInspectionMarks.ISelectedCoverage[] = [];
    for (const range of observations.coverage) {
      const row = range.coverage;
      if (!matches(range.scope, row)) continue;
      const hasFindings: boolean =
        byFinding
          .get(address(range.scope, row))
          ?.some((episode) => sharesSample(range, episode)) ?? false;
      if (!selects(row.paths ?? [])) continue;
      coverage.push({
        range,
        status: row.success
          ? hasFindings
            ? "checked-with-findings"
            : "checked-clear"
          : row.type,
      });
    }
    return {
      coverage,
      episodes,
      totalCoverage: observations.coverage.length,
      totalEpisodes: observations.episodes.length,
    };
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
    if (expectedOutputFrames !== undefined && expectedOutputFrames < 1)
      throw new Error(
        "Expected inspection output frames must be a positive integer.",
      );

    const episodes: IMutableEpisode[] = [];
    const coverage: IMutableCoverage[] = [];
    const scopes: Map<string, IOpenScope> = new Map();
    let filmSeconds: number = -Infinity;
    let previousOutputFrame: number = -1;
    let previousOutputSeconds: number = -Infinity;
    let observedOutputFrames: number = 0;
    for (const packet of packets) {
      const { time } = packet;
      if (time.filmSeconds < 0 || time.filmSeconds < filmSeconds)
        throw new Error("Inspection samples must be ordered by film seconds.");
      filmSeconds = time.filmSeconds;

      const frame: number | undefined = time.outputFrame;
      if (frame !== undefined) {
        if (
          frame < 0 ||
          (expectedOutputFrames !== undefined && frame >= expectedOutputFrames)
        )
          throw new Error(
            "Inspection output frame is outside the expected schedule.",
          );
        if (
          frame < previousOutputFrame ||
          (frame === previousOutputFrame &&
            time.filmSeconds !== previousOutputSeconds) ||
          (frame > previousOutputFrame &&
            time.filmSeconds === previousOutputSeconds)
        )
          throw new Error(
            "Inspection output indices must agree with the film clock.",
          );
        if (frame !== previousOutputFrame) {
          ++observedOutputFrames;
          previousOutputFrame = frame;
          previousOutputSeconds = time.filmSeconds;
        }
      }

      const previous: IOpenScope | undefined = scopes.get(packet.scope);
      const previousTime: IAutoMovieInspectionDiagnostics.ITime | undefined =
        previous?.packet.time;
      if (previousTime?.filmSeconds === time.filmSeconds) {
        if (
          previous!.packet !== packet &&
          JSON.stringify(previous!.packet) !== JSON.stringify(packet)
        )
          throw new Error("Repeated inspection sample has conflicting evidence.");
        continue;
      }

      const precedingFrame: number | undefined = previousTime?.outputFrame;

      const adjacent: IOpenScope | undefined =
        previous !== undefined &&
        frame !== undefined &&
        precedingFrame !== undefined &&
        frame === precedingFrame + 1 &&
        sameInspectionShotClock(previous.shotClock, time)
          ? previous
          : undefined;
      const checked: Map<string, IMutableCoverage> = appendCoverage(
        packet,
        adjacent,
        coverage,
      );
      scopes.set(packet.scope, {
        packet,
        shotClock: adjacent?.shotClock ?? time,
        coverage: checked,
        episodes: appendEpisodes(packet, checked, adjacent, episodes),
      });
    }

    return {
      episodes,
      coverage,
      observedOutputFrames,
      ...(expectedOutputFrames === undefined ? {} : { expectedOutputFrames }),
      hasBlockingFinding: episodes.some(({ worst }: IMutableEpisode): boolean =>
        AutoMovieRenderDelivery.isBlockingInspectionFinding(worst.finding),
      ),
      unresolvedRequiredCoverage:
        (expectedOutputFrames !== undefined &&
          observedOutputFrames !== expectedOutputFrames) ||
        coverage.some(({ coverage: row }: IMutableCoverage): boolean =>
          AutoMovieRenderDelivery.isUnresolvedRequiredCoverage(row),
        ),
    };
  }
}

/*
 * Whether an object and every ancestor are visible.
 */
function shown(object: THREE.Object3D): boolean {
  for (
    let current: THREE.Object3D | null = object;
    current !== null;
    current = current.parent
  )
    if (!current.visible) return false;
  return true;
}

/*
 * Both records join consecutive samples of one scope, so they share a sample
 * exactly when their clock intervals meet. The film clock dates every sample,
 * including an off-grid one without an output frame. The first witness can
 * precede its enclosing sample but lies after the sample before it, so it
 * still bounds the episode's first sample from below.
 */
function sharesSample(
  range: IAutoMovieInspectionDiagnostics.ICoverageRange,
  episode: IAutoMovieInspectionDiagnostics.IEpisode,
): boolean {
  return (
    episode.first.time.filmSeconds <= range.last.filmSeconds &&
    episode.last.filmSeconds >= range.first.filmSeconds
  );
}

/*
 * An episode while its end and worst witness can still advance.
 */
type IMutableEpisode = {
  -readonly [K in keyof IAutoMovieInspectionDiagnostics.IEpisode]: IAutoMovieInspectionDiagnostics.IEpisode[K];
};

/*
 * A coverage range while its last observed clock can still advance.
 */
type IMutableCoverage = {
  -readonly [K in keyof IAutoMovieInspectionDiagnostics.ICoverageRange]: IAutoMovieInspectionDiagnostics.ICoverageRange[K];
};

/*
 * The previous observation and open ranges for one continuity occurrence.
 */
interface IOpenScope {
  /*
   * Last distinct sample seen for this occurrence.
   */
  packet: IAutoMovieInspectionDiagnostics;

  shotClock: IAutoMovieInspectionDiagnostics.ITime;

  /*
   * Episodes with checked coverage in that sample.
   */
  episodes: Map<string, IMutableEpisode>;

  /*
   * Coverage ranges with an observation in that sample.
   */
  coverage: Map<string, IMutableCoverage>;
}

/*
 * Extend matching coverage rows or start new ranges at the current sample.
 */
function appendCoverage(
  packet: IAutoMovieInspectionDiagnostics,
  adjacent: IOpenScope | undefined,
  output: IMutableCoverage[],
): Map<string, IMutableCoverage> {
  const current: Map<string, IMutableCoverage> = new Map();
  for (const row of packet.coverage) {
    const key: string = AutoMovieRenderInspectionMarks.coverageKey(row);
    if (current.has(key))
      throw new Error(
        "Inspection sample has duplicate coverage for one obligation.",
      );

    const previous: IMutableCoverage | undefined = adjacent?.coverage.get(key);
    if (previous !== undefined && sameCoverage(previous.coverage, row)) {
      previous.last = packet.time;
      ++previous.samples;
      current.set(key, previous);
      continue;
    }

    const range: IMutableCoverage = {
      scope: packet.scope,
      first: packet.time,
      last: packet.time,
      samples: 1,
      sampledShotClock: true,
      coverage: row,
    };
    output.push(range);
    current.set(key, range);
  }
  return current;
}

/*
 * Extend witnessed episodes only if this and the preceding sample checked the
 * evidence.
 */
function appendEpisodes(
  packet: IAutoMovieInspectionDiagnostics,
  coverage: ReadonlyMap<string, IMutableCoverage>,
  adjacent: IOpenScope | undefined,
  output: IMutableEpisode[],
): Map<string, IMutableEpisode> {
  const current: Map<string, IMutableEpisode> = new Map();
  const found: Set<string> = new Set();
  for (const finding of packet.findings) {
    const key: string = JSON.stringify([
      finding.check,
      finding.key,
      finding.code,
      finding.paths,
    ]);
    if (found.has(key))
      throw new Error(
        "Inspection sample has duplicate evidence for one finding.",
      );
    found.add(key);

    const observation: IAutoMovieInspectionDiagnostics.IObservation = {
      time: finding.witness.time ?? packet.time,
      finding,
    };
    const sampledShotClock: boolean =
      observation.time.shot === undefined ||
      sameInspectionShotClock(observation.time, packet.time);
    const checked: boolean =
      coverage.get(AutoMovieRenderInspectionMarks.coverageKey(finding))?.coverage.success === true;
    const previous: IMutableEpisode | undefined = checked
      ? adjacent?.episodes.get(key)
      : undefined;
    if (previous !== undefined) {
      if (compareInspectionFindings(finding, previous.worst.finding) > 0)
        previous.worst = observation;
      previous.last = packet.time;
      ++previous.samples;
      if (!sampledShotClock) previous.sampledShotClock = false;
      current.set(key, previous);
      continue;
    }

    const episode: IMutableEpisode = {
      scope: packet.scope,
      first: observation,
      worst: observation,
      last: packet.time,
      samples: 1,
      sampledShotClock,
    };
    output.push(episode);
    if (checked) current.set(key, episode);
  }
  return current;
}

/*
 * Test whether one obligation has the same outcome and policy at both samples.
 */
function sameCoverage(
  previous: IAutoMovieInspectionDiagnostics.ICoverage,
  current: IAutoMovieInspectionDiagnostics.ICoverage,
): boolean {
  if (
    previous.required !== current.required ||
    (previous.success ? "checked" : previous.type) !==
      (current.success ? "checked" : current.type) ||
    previous.basis !== current.basis ||
    previous.paths?.length !== current.paths?.length ||
    previous.paths?.some((path, index) => path !== current.paths?.[index]) ===
      true
  )
    return false;
  if (previous.success || current.success) return true;
  return previous.reason === current.reason;
}
