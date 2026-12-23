import type { AutoMovieInspectionShade } from "@automovie/interface";
import type { ChangeEvent, JSX } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";

/**
 * Shade and surface: how surfaces are coloured and whether they are drawn.
 *
 * The page draws the request's first pass, so the shade shown is `passes[0]`;
 * choosing one replaces every pass with it.
 */
export function InspectorShadePanel(
  props: IProps,
): JSX.Element {
  const { request, dispatch }: typeof props.context = props.context;
  return (
    <fieldset>
      <legend>Shade</legend>
      <select
        aria-label="Shade"
        value={request.passes[0]}
        onChange={(event: ChangeEvent<HTMLSelectElement>): void => {
          const shade: AutoMovieInspectionShade | undefined =
            OPTIONS[event.target.selectedIndex];
          if (shade !== undefined) dispatch({ type: "shade", shade });
        }}
      >
        {OPTIONS.map(
          (shade: AutoMovieInspectionShade): JSX.Element => (
            <option key={shade} value={shade}>
              {shade}
            </option>
          ),
        )}
      </select>{" "}
      <label>
        <input
          type="checkbox"
          checked={request.inspection.surface}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            dispatch({
              type: "switch",
              key: "surface",
              on: event.target.checked,
            })
          }
        />{" "}
        surface
      </label>
    </fieldset>
  );
}

interface IProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}

/**
 * Every shade offered.
 */
const SHADES: IShadeIndex = {
  beauty: "beauty",
  depth: "depth",
  mask: "mask",
  normal: "normal",
  outline: "outline",
  pose: "pose",
  albedo: "albedo",
  graphics: "graphics",
  clay: "clay",
  faces: "faces",
};

/**
 * The shades in option order.
 */
const OPTIONS: AutoMovieInspectionShade[] = Object.values(SHADES);

/**
 * Each shade keyed by itself, so the compiler refuses a list that misses one.
 */
type IShadeIndex = { [Shade in AutoMovieInspectionShade]: Shade };
