import type { IProp } from "../../catalog/stage";

/** A satin coat for the unpainted parts of the stage props. Keep authored finishes. */
export function satin(props: readonly IProp[]): readonly IProp[] {
  return props.map((prop) => {
    const { model } = prop;
    const parts = model.parts.map((part) => {
      const material = part.surface ?? model.physics?.material;
      return part.roughness !== undefined || part.material !== undefined ||
        (typeof material === "object" && material.appearance?.roughness !== undefined)
        ? part
        : { ...part, roughness: 0.55 };
    });
    return { ...prop, model: { ...model, parts } };
  });
}
