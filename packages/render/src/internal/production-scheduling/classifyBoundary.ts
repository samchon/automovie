import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieClassifyPlaybackBoundary } from "@automovie/interface";

/** Ask film for both source clocks and continuity of the retained edit. */
export function classifyBoundary(
  props: IAutoMovieClassifyPlaybackBoundary.IProps,
): IAutoMovieClassifyPlaybackBoundary.IResult {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return compiler.film.boundary(props);
  } finally {
    compiler.close();
  }
}
