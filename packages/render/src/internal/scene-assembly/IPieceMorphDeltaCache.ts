import type { ISparseMorphLayout } from "./ISparseMorphLayout";

/**
 * Pre-indexed per-piece target-to-CSR lookup tables built once when a piece
 * first receives in-place `applyShape` morph-delta writes (#5154).
 *
 * Grouping CSR entry offsets by local target index lets each slider frame
 * scatter only the updated targets in flat typed-array loops without building
 * per-frame maps or scanning unaffected vertices.
 */
export interface IPieceMorphDeltaCache {
  /** Detached instance-owned sparse morph layout this cache indexes. */
  readonly layout: ISparseMorphLayout;

  /** Local target index by target name for O(1) piece membership checks. */
  readonly targetIndexByName: ReadonlyMap<string, number>;

  /** Prefix-sum offsets `[0 .. targetCount]` into `posEntryOffsets` / `posSourceVertices`. */
  readonly posTargetStarts: Int32Array;

  /** Flat `4 * entryIndex` write offsets into `layout.posEntries`. */
  readonly posEntryOffsets: Int32Array;

  /** Source mesh vertex index corresponding to each position CSR entry. */
  readonly posSourceVertices: Int32Array;

  /** Prefix-sum offsets `[0 .. targetCount]` into `normEntryOffsets` / `normSourceVertices`, or null when `!layout.hasNormals`. */
  readonly normTargetStarts: Int32Array | null;

  /** Flat `4 * entryIndex` write offsets into `layout.normEntries`, or null when `!layout.hasNormals`. */
  readonly normEntryOffsets: Int32Array | null;

  /** Source mesh vertex index corresponding to each normal CSR entry, or null when `!layout.hasNormals`. */
  readonly normSourceVertices: Int32Array | null;
}
