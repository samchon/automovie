import type {
  IAutoMovieDrawDepthResult,
  IAutoMovieDrawDescription,
  IAutoMovieDrawFlowResult,
  IAutoMovieDrawMovementResult,
  IAutoMovieDrawResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawPageRequest } from "./IAutoMovieRenderDrawPageRequest";

/**
 * The browser page a draw session drives, declared as the five Playwright
 * `Page` methods it calls, so a Playwright page fits as it is and a test passes
 * a recording double.
 *
 * Functions handed to `waitForFunction` and `evaluate` run inside the page, so
 * they read only their argument; the init script is text.
 */
export interface IAutoMovieRenderDrawPage {
  /**
   * Run a script's text in the page before any of its own scripts, on every
   * load. The text form is the one Playwright's `Page.addInitScript` takes
   * without serialising an argument, so a real page fits without a cast.
   */
  addInitScript(script: IAutoMovieRenderDrawPage.IInitScript): Promise<unknown>;

  /**
   * Load an address and wait for its `load` event within the given
   * milliseconds.
   */
  goto(
    url: string,
    options: IAutoMovieRenderDrawPage.INavigationOptions,
  ): Promise<unknown>;

  /**
   * Resolve once `predicate(arg)`, run in the page, is truthy; reject after
   * `options.timeout` milliseconds.
   */
  waitForFunction<T>(
    predicate: (arg: T) => unknown,
    arg: T,
    options: IAutoMovieRenderDrawPage.IWaitOptions,
  ): Promise<unknown>;

  /**
   * Run `task(arg)` in the page and resolve with its JSON result, awaiting a
   * returned promise; a throw in the page rejects with its message. The
   * argument is one of the session's typed requests, each with its answer.
   */
  evaluate(
    task: (
      arg: IAutoMovieRenderDrawPageRequest.IDescribe,
    ) => Promise<IAutoMovieDrawDescription>,
    arg: IAutoMovieRenderDrawPageRequest.IDescribe,
  ): Promise<IAutoMovieDrawDescription>;
  evaluate(
    task: (
      arg: IAutoMovieRenderDrawPageRequest.IDraw,
    ) => Promise<IAutoMovieDrawResult>,
    arg: IAutoMovieRenderDrawPageRequest.IDraw,
  ): Promise<IAutoMovieDrawResult>;
  evaluate(
    task: (
      arg: IAutoMovieRenderDrawPageRequest.IFlow,
    ) => Promise<IAutoMovieDrawFlowResult>,
    arg: IAutoMovieRenderDrawPageRequest.IFlow,
  ): Promise<IAutoMovieDrawFlowResult>;
  evaluate(
    task: (
      arg: IAutoMovieRenderDrawPageRequest.IDepth,
    ) => Promise<IAutoMovieDrawDepthResult>,
    arg: IAutoMovieRenderDrawPageRequest.IDepth,
  ): Promise<IAutoMovieDrawDepthResult>;
  evaluate(
    task: (
      arg: IAutoMovieRenderDrawPageRequest.IMovement,
    ) => Promise<IAutoMovieDrawMovementResult>,
    arg: IAutoMovieRenderDrawPageRequest.IMovement,
  ): Promise<IAutoMovieDrawMovementResult>;

  /** Close the page. */
  close(): Promise<unknown>;
}

/** The script and option arguments of the page methods. */
export namespace IAutoMovieRenderDrawPage {
  /** An init script given as text. */
  export interface IInitScript {
    /** The script's source text. */
    content: string;
  }

  /** How `goto` waits for the loaded page. */
  export interface INavigationOptions {
    /** Wait for the page's `load` event. */
    waitUntil: "load";

    /** The longest wait, milliseconds. */
    timeout?: number;
  }

  /** How long `waitForFunction` waits. */
  export interface IWaitOptions {
    /** The longest wait before rejecting, milliseconds. */
    timeout: number;
  }
}
