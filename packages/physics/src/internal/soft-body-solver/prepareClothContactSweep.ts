import type { IndexedClothMoment } from "../soft-body-contact/IndexedClothMoment";
import type { ProjectIndexedClothContact } from "../soft-body-contact/ProjectIndexedClothContact";

/**
 * Bind only the integrator's private buffers. The public projector can
 * observe getters and nested reads. Its calls must not be elided.
 * A pass that made no correction is the identity for these precise
 * endpoints and masses, including after a rewind or anchor release.
 */
export function prepareClothContactSweep(
  project: ProjectIndexedClothContact,
  moment: IndexedClothMoment,
): () => void {
  const { position, predicted, inverseMass } = moment;
  const massOffset: number = position.length + predicted.length;
  let saved: Float64Array | undefined;
  let clear: boolean = false;
  function same(values: Float64Array, offset: number): boolean {
    for (let i: number = 0; i < values.length; ++i)
      if (
        !Object.is(values[i], saved![offset + i]) ||
        !Number.isFinite(values[i])
      )
        return false;
    return true;
  }
  return (): void => {
    if (
      clear &&
      same(predicted, 0) &&
      same(position, predicted.length) &&
      same(inverseMass, massOffset)
    )
      return;
    clear = false;
    const result = project(moment);
    if (result.faces || result.edges || result.swept) return;
    // One snapshot per run, seven doubles per particle for both endpoints and mass.
    saved ??= new Float64Array(massOffset + inverseMass.length);
    saved.set(predicted);
    saved.set(position, predicted.length);
    saved.set(inverseMass, massOffset);
    clear = true;
  };
}
