import { AutoMovieGeometryTypography } from "@automovie/geometry";
import type {
  IAutoMovieBuildTextGeometry,
  IAutoMovieFont,
} from "@automovie/interface";

/**
 * Prepare each text of the graphics of one mount once, however many keys show it.
 *
 * Text that stays the same in another colour or at another place of its surface is
 * neither classified, set and triangulated again, nor searched again for its line
 * breaks.
 */
export function shareText(): {
  readonly needsShaping: (text: string) => boolean;
  readonly prepareGeometry: typeof AutoMovieGeometryTypography.prepareTextGeometry;
  readonly prepareBreaks: (text: string) => AutoMovieGeometryTypography.ITextBreaks;
} {
  type IGeometry = ReturnType<typeof AutoMovieGeometryTypography.prepareTextGeometry>;
  const shaped: Map<string, boolean> = new Map();
  const fonts: Map<IAutoMovieFont, number> = new Map();
  const geometries: Map<string, IGeometry> = new Map();
  const breaks: Map<string, AutoMovieGeometryTypography.ITextBreaks> = new Map();
  function numberOf(font: IAutoMovieFont): number {
    const known: number = fonts.get(font) ?? fonts.size;
    fonts.set(font, known);
    return known;
  }
  return {
    needsShaping: (text: string): boolean => {
      const known: boolean =
        shaped.get(text) ?? AutoMovieGeometryTypography.needsShaping(text);
      shaped.set(text, known);
      return known;
    },
    prepareGeometry: (props: IAutoMovieBuildTextGeometry.IProps): IGeometry => {
      const key: string = JSON.stringify([
        numberOf(props.font),
        (props.fallbacks ?? []).map((font: IAutoMovieFont): number => numberOf(font)),
        props.text,
        props.size,
        props.tolerance,
        props.box.width,
        props.box.height,
        props.align ?? "start",
        props.lineHeight ?? 1,
      ]);
      const known: IGeometry =
        geometries.get(key) ?? AutoMovieGeometryTypography.prepareTextGeometry(props);
      geometries.set(key, known);
      return known;
    },
    prepareBreaks: (text: string): AutoMovieGeometryTypography.ITextBreaks => {
      const known: AutoMovieGeometryTypography.ITextBreaks =
        breaks.get(text) ?? AutoMovieGeometryTypography.breakTextLines(text);
      breaks.set(text, known);
      return known;
    },
  };
}
