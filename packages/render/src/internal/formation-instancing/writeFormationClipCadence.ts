import type { IAutoMovieRenderFormationCadence } from "../../scene/formation/IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";

export function writeFormationClipCadence(
  cycle: IAutoMovieRenderFormationClip,
  cadence: IAutoMovieRenderFormationCadence,
): IAutoMovieRenderFormationCadence {
  cycle.active = cadence.take;
  cycle.uniforms.automovieCycleTexture.value = cadence.take.texture;
  cycle.uniforms.automovieCycleSamples.value = cadence.take.samples;
  cycle.uniforms.automovieCycleOnce.value = cadence.take.once ? 1 : 0;
  cycle.uniforms.automovieCycleAdvance.value = cadence.advance;
  cycle.uniforms.automovieCycleTurn.value = cadence.turn;
  return cadence;
}
