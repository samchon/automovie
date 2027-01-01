import type { IAutoMovieCompilerExecution } from "@automovie/compiler";

import type { IMotionRow } from "./IMotionRow.ts";

/**
 * One thing the motion benchmark measures.
 *
 * Each file of `workloads/` exports one. The runner and the comparison read the
 * folder, so a new file is run and compared without another edit. The file
 * imports the packages as types only: the comparison loads it without an
 * engine, and `load` reads the version under test.
 */
export interface IMotionWorkload<Source = unknown> {
  /** What `--workload` and every row call it. No two workloads share one. */
  readonly name: string;

  /** For pure optimizations, require every finding in order, including repeats. */
  readonly exact?: boolean;

  /** Blocks of arguments. A block runs every combination of its values. */
  readonly inputs: readonly IMotionWorkload.IInputs[];

  /** The labels expected for an input. Omit for one row without a label. */
  cases?(input: IMotionWorkload.IInput): readonly string[];

  /** Read the modules the work needs from the version under test. */
  load(read: IMotionWorkload.IRead): Source;

  /** Do the work of one combination and report a row for each of its cases. */
  run(source: Source, trial: IMotionWorkload.ITrial): Promise<void>;

  /** The comparison reads only reported values and never opens a module. */
  readonly comparesRowsOnly?: boolean;

  /** Cross-version checks consist solely of per-side requirements and transitive equalities. */
  readonly comparesByEquality?: boolean;

  /** The fields a measured row must have. */
  required(row: IMotionRow): readonly string[];

  /**
   * What differs between two measured rows of one input beyond their hashes,
   * which the comparison always holds equal. Each entry is a fault. `read` loads the modules of
   * the newer version.
   */
  compare?(
    base: IMotionRow,
    head: IMotionRow,
    read: IMotionWorkload.IRead,
  ): readonly string[];
}

/** What a workload reads, is given and reports. */
export declare namespace IMotionWorkload {
  /** One block of arguments: the values each argument takes, by its name. */
  export type IInputs = Readonly<Record<string, readonly string[]>>;

  /** One combination of a block: the value of each argument, by its name. */
  export type IInput = Readonly<Record<string, string>>;

  /**
   * Load a module of the version under test: a package by its name, or a file
   * of this folder by a path from it.
   */
  export type IRead = <Module>(specifier: string) => Module;

  /** What one run of the work is given. */
  export interface ITrial {
    /** The arguments of this run. */
    readonly input: IInput;

    /** Seed of everything the work draws at random. */
    readonly seed: number;

    /** Give this to every session, so that its work is counted. `undefined` when nobody asks. */
    readonly observe: IAutoMovieCompilerExecution.Observe | undefined;

    /** Take the counts since the previous call, for work reported later. */
    workSinceLast?(): Readonly<Record<string, number>>;

    /** Mark a deferred request just before starting it, then null before teardown. */
    enter?(label: string | null): void;

    /** Stream the boundaries of counted requests, including setup and teardown before deferred reporting. */
    progress?(phase: string, label?: string): void;

    /** Hand over the row of one case. */
    report(row: IReport): void;
  }

  /** A row without what the runner knows. */
  export type IReport = Pick<IMotionRow, "case" | "outcome" | "inputHash" | "work"> & Readonly<Record<string, unknown>>;
}
