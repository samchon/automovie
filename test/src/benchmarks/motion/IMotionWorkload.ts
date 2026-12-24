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

  /** Blocks of arguments. A block runs every combination of its values. */
  readonly inputs: readonly IMotionWorkload.IInputs[];

  /** Read the modules the work needs from the version under test. */
  load(read: IMotionWorkload.IRead): Source;

  /** Do the work of one combination and report a row for each of its cases. */
  run(source: Source, trial: IMotionWorkload.ITrial): Promise<void>;

  /** The fields a measured row must have. */
  required(row: IMotionRow): readonly string[];

  /**
   * What differs between two measured rows of one input beyond their hashes,
   * which the comparison always holds equal. Each entry is a fault.
   */
  compare?(base: IMotionRow, head: IMotionRow): readonly string[];

  /** How a browser plays the workload, when it can be drawn. */
  readonly screen?: IMotionWorkload.IScreen;
}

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

    /** Hand over the row of one case. */
    report(row: IReport): void;
  }

  /** A row without what the runner knows. */
  export type IReport = Pick<IMotionRow, "case" | "outcome" | "inputHash"> & Readonly<Record<string, unknown>>;

  /** The page that plays the workload, and what it is played with. */
  export interface IScreen {
    /** The page's script, from this folder. It sets `playMotionWorkload` on the global object. */
    readonly entry: string;

    /** Blocks of arguments the page is played with. */
    readonly inputs: readonly IInputs[];

    /** Names of the views the page is played in, one after another. */
    readonly views: readonly string[];
  }

  /** What the page's script receives. */
  export interface IPlay {
    /** The arguments to play. */
    readonly input: IInput;

    /** Seed of everything the page draws at random. */
    readonly seed: number;

    /** One of the screen's `views`. */
    readonly view: string;

    /** Frames drawn before the measured ones. */
    readonly warmup: number;
  }

  /** What the page's script returns, beside its own numbers. */
  export interface IPlayed {
    /** Name of the graphics driver, as the WebGL context gives it. */
    readonly renderer: string;

    /** Whether that driver draws on the processor, so its times say nothing of a graphics card. */
    readonly softwareRenderer: boolean;

    /** The page's own numbers. */
    readonly [field: string]: unknown;
  }
}
