/** The settings text and path context used to complete existing pnpm catalogs. */
export interface IAutoMovieTemplateWorkspaceRequest {
  /** Directory against which relative links in the YAML resolve. */
  directory: string;

  /** Contents of the current `pnpm-workspace.yaml` file. */
  source: string;
}

/** The workspace settings operations. */
export namespace IAutoMovieTemplateWorkspaceRequest {
  /** Render the settings of a new installation. */
  export interface ICreate {
    /** Discriminates new settings from catalog completion. */
    type: "create";

    /**
     * `production` renders standalone catalogs and build policy. `workspace`
     * also lists the workspace member globs.
     */
    kind: "production" | "workspace";
  }

  /** Complete the catalogs of an existing workspace file. */
  export interface IComplete extends IAutoMovieTemplateWorkspaceRequest {
    /** Discriminates catalog completion from new settings. */
    type: "complete";
  }

  /**
   * Catalog completion without a mode, accepted as legacy input.
   *
   * Callers passed it before modes were named. It renders exactly as
   * {@link IComplete}, the current form.
   */
  export interface ILegacy extends IAutoMovieTemplateWorkspaceRequest {
    /** Absent, so the request completes catalogs. */
    type?: never;
  }

  /** One named workspace rendering mode. */
  export type Mode = ICreate | IComplete;

  /**
   * A named mode, an untagged completion, or the older bare `kind` string for
   * new settings.
   *
   * The bare `kind` string is legacy input for {@link ICreate}.
   */
  export type Input = Mode | ILegacy | ICreate["kind"];
}
