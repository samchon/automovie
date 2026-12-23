import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { formatInspectorColor } from "./formatInspectorColor";

/** The colours of a path in words. */
export function describeInspectorColors(
  props: IAutoMovieViewerInspectorScene.IPathColors,
): string {
  const { colors, textured }: IAutoMovieViewerInspectorScene.IPathColors = props;
  const text: string =
    colors.length === 0
      ? "a colour its shader computes"
      : colors.length === 1
        ? formatInspectorColor(colors[0]!)
        : `${colors.length} colours`;
  return textured ? `${text}, textured` : text;
}
