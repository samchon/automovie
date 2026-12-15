import type {
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionView,
  IAutoMovieListInspectionKindsProps,
} from "@automovie/interface";

import { formatInspectionRequest } from "../../internal/inspection-identity/formatInspectionRequest";
import { formatInspectionView } from "../../internal/inspection-identity/formatInspectionView";
import { listKindOptions as listKindOptionsInternal } from "../../internal/inspection-identity/listKindOptions";
import { parseInspectionRequest } from "../../internal/inspection-identity/parseInspectionRequest";
import { parseInspectionView } from "../../internal/inspection-identity/parseInspectionView";

/** Public operations for Auto Movie Render Inspection Request. */
export namespace AutoMovieRenderInspectionRequest {
  /**
   * Write request values that round-trip through `parseRequest`.
   *
   * Write keys in `AutoMovieRenderInspectionKeys` order and omit absent values.
   */
  export function formatRequest(
    request: IAutoMovieInspectionRequest,
  ): [key: string, value: string][] {
    return formatInspectionRequest(request);
  }

  /**
   * Write a view that round-trips through `parseView`.
   *
   * Omit world +Y up for fixed cameras. Use the shortest round-tripping numbers.
   */
  export function formatView(
    view: IAutoMovieInspectionView,
  ): string {
    return formatInspectionView(view);
  }

  /**
   * List supplied, measured and declared mark kinds.
   *
   * Declared-only kinds have no default colour until observed.
   */
  export function listKindOptions(
    props: IAutoMovieListInspectionKindsProps,
    declared?: readonly string[],
  ): ReadonlyMap<string, number | undefined> {
    return listKindOptionsInternal(props, declared);
  }

  /**
   * Read the inspection grammar shared by address queries and the CLI.
   *
   * See `docs/capture-requests.md` for keys and defaults. Bare switches are
   * enabled. Reject malformed values with the offending key.
   */
  export function parseRequest(
    read: (key: string) => string | null | undefined,
  ): IAutoMovieInspectionRequest {
    return parseInspectionRequest(read);
  }

  /**
   * Read a delivery, fixed or named camera view.
   *
   * Fixed coordinates use world metres and optional `@ortho=<metres per pixel>`
   * or `@up`. Named views accept `@ortho`, `@follow`, and either `@focus` or
   * `@flagged`. Resolve name availability against the subject later.
   *
   * Refuse invalid coordinates, duplicate or incompatible switches, and invalid
   * scales or up directions.
   */
  export function parseView(text: string): IAutoMovieInspectionView {
    return parseInspectionView(text);
  }
}
