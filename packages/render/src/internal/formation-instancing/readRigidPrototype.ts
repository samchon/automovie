import type { IAutoMovieModel } from "@automovie/interface";

/**
 * Snapshot the data consumed by rigid flattening before the next source is
 * requested. Include ordered part names, transforms, winding, attributes and
 * material variants. Runtime model names belong to each pick binding.
 *
 * The two prototype objects mark record and array boundaries. Neither can
 * occur as a scalar. Object.is preserves signed coordinates and absent fields
 * differ from explicit undefined. Opaque sources keep the direct path.
 */
export function readRigidPrototype(
  model: IAutoMovieModel,
): readonly unknown[] | undefined {
  if (Object.getOwnPropertyDescriptor(model, "origin")?.value !== "generated" ||
    Object.getOwnPropertyDescriptor(model, "skeleton")?.value !== null ||
    Object.getOwnPropertyDescriptor(model, "asset")?.value !== null ||
    "lookAt" in model || "expressionJoints" in model || "visemeJoints" in model)
    return undefined;
  // Labels are observed by scene assembly even though they do not alter
  // the merged vertices. Never elide a live label getter on a matching model.
  for (const key of ["id", "name"] as const) {
    const label: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
      model,
      key,
    );
    if (label === undefined || !("value" in label)) return undefined;
  }
  const values: unknown[] = [];
  const active: Set<object> = new Set();
  function append(value: unknown): boolean {
    if (typeof value === "symbol" || typeof value === "function") return false;
    if (value === null || typeof value !== "object") {
      values.push(value);
      return true;
    }
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype !== (Array.isArray(value) ? Array.prototype : Object.prototype) ||
      active.has(value)) return false;
    active.add(value);
    const keys: (string | symbol)[] = Reflect.ownKeys(value);
    values.push(prototype, keys.length);
    for (const key of keys) {
      if (typeof key !== "string") return false;
      const descriptor: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
        value,
        key,
      );
      if (descriptor === undefined || !("value" in descriptor)) return false;
      values.push(key);
      if (!append(descriptor.value)) return false;
    }
    active.delete(value);
    return true;
  }
  for (const key of ["parts", "materials"] as const) {
    const field: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
      model,
      key,
    );
    if (
      field === undefined ||
      !Array.isArray(field.value) ||
      !append(field.value)
    )
      return undefined;
  }
  return values;
}
