import type { IFilmMediumPass } from "./IFilmMediumPass";

/**
 * Release the pass's march target, its programs, its copy program and its
 * quad's geometry. The pass compiles and allocates afresh if applied again.
 */
export function disposeFilmMediumPass(pass: IFilmMediumPass): void {
  pass.target?.dispose();
  pass.target = null;
  for (const program of pass.programs.values()) program.dispose();
  pass.programs.clear();
  pass.hazes.clear();
  pass.copy.dispose();
  pass.quad.geometry.dispose();
}
