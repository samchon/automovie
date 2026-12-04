import { assertScaffoldProjectName } from "../internal/scaffold/assertScaffoldProjectName";
import { createScaffold } from "../internal/scaffold/createScaffold";
import { isScaffoldInstruction } from "../internal/scaffold/isScaffoldInstruction";
import { renderScaffoldWorkspace } from "../internal/scaffold/renderScaffoldWorkspace";
import type { IAutoMovieTemplateScaffoldProps } from "./IAutoMovieTemplateScaffoldProps";
import type { IAutoMovieTemplateWorkspaceRequest } from "./IAutoMovieTemplateWorkspaceRequest";

/** Prepare the files and workspace settings used by the AutoMovie creator. */
export namespace AutoMovieTemplateScaffold {
  /**
   * Assemble the files for one AutoMovie installation.
   *
   * Keys are installation-relative paths with forward slashes. The caller
   * writes the UTF-8 text to disk.
   *
   * @throws If the name is invalid, inputs are unreadable, or paths collide.
   */
  export function create(
    props: IAutoMovieTemplateScaffoldProps,
  ): Record<string, string> {
    return createScaffold(props);
  }

  /**
   * Identify the installed paths AutoMovie may replace.
   *
   * Pass a key from {@link create}. AutoMovie owns only `AGENTS.md` and
   * `.agents/`. The installer writes project-owned files only when absent.
   */
  export function isInstruction(relative: string): boolean {
    return isScaffoldInstruction(relative);
  }

  /**
   * Return pnpm workspace YAML for the caller to write.
   *
   * New layouts get catalogs and build policy. Workspace roots also get
   * member globs. Completion preserves existing settings and catalog layout.
   * Compatible linked SDK siblings supply missing entries without overrides.
   * The original text is returned when nothing is missing.
   *
   * @throws If required package data or a linked manifest cannot be read, or
   * the existing YAML or a required mapping is invalid.
   */
  export function renderWorkspace(
    input: IAutoMovieTemplateWorkspaceRequest.Input,
  ): string {
    return renderScaffoldWorkspace(input);
  }

  /**
   * Trim and admit one portable directory segment.
   *
   * @throws For empty names, dot segments, trailing dots, reserved path
   * characters, ASCII controls below U+0020, or reserved device names with
   * or without an extension.
   */
  export function assertProjectName(name: string): string {
    return assertScaffoldProjectName(name);
  }
}
