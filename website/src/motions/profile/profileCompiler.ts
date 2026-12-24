import { AutoMovieCompiler } from "@automovie/compiler";

declare const PROFILE_WORK: typeof import("./profileWork").PROFILE_WORK | undefined;

/**
 * Create a compiler session connected to the active profile work observer when
 * running under `--work`. Default profile runs erase `PROFILE_WORK` at bundle
 * time and construct an unobserved session with zero observer overhead.
 */
export function createProfileCompiler(
  props: AutoMovieCompiler.IProps = {},
): AutoMovieCompiler {
  if (typeof PROFILE_WORK === "undefined" || props.observe !== undefined)
    return new AutoMovieCompiler(props);
  return new AutoMovieCompiler({ ...props, observe: PROFILE_WORK.observe });
}
