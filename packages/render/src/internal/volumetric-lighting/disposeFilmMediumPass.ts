import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IFilmMediumPass } from "./IFilmMediumPass";

/**
 * Release the pass's march target, its programs, its copy program and its
 * quad's geometry. The pass compiles and allocates afresh if applied again.
 */
export function disposeFilmMediumPass(pass: IFilmMediumPass): void {
  const { target } = pass;
  pass.target = null;
  const releases: (() => void)[] = [];
  if (target !== null) releases.push(() => target.dispose());
  for (const program of pass.programs.values())
    releases.push(() => program.dispose());
  pass.programs.clear();
  pass.hazes.clear();
  releases.push(
    () => pass.copy.dispose(),
    () => pass.quad.geometry.dispose(),
  );
  restoreRenderModeState(releases);
}
