import type { IHumanLimbKey } from "../IHumanLimbKey";

/**
 * The entry pose and course frame are borrowed. Guard all their fields, even
 * in-place edits, without reading accessors. Only the ordinary stop generated
 * by prepareShareApproach has this shape. Live goals and other key policies
 * keep their own fit.
 */
export function guardShareOpening(key: IHumanLimbKey): (() => boolean) | undefined {
  interface IRecord {
    readonly source: object;
    readonly prototype: unknown;
    readonly fields: string[];
    readonly values: unknown[];
  }
  const records: IRecord[] = [];
  const sources: Set<object> = new Set([key]);
  for (const source of sources) {
    const prototype: unknown = Object.getPrototypeOf(source);
    if (prototype !== Object.prototype && prototype !== Array.prototype && prototype !== null)
      return undefined;
    const fields: string[] = Object.getOwnPropertyNames(source);
    const values: unknown[] = [];
    for (const field of fields) {
      if (source === key && field !== "type" && field !== "time" &&
          field !== "frame" && field !== "pose" && field !== "goal")
        return undefined;
      if (source !== key && source === key.goal && field !== "point" &&
          field !== "bend" && field !== "rotation" && field !== "reach")
        return undefined;
      const entry: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(source, field);
      if (entry === undefined || !("value" in entry)) return undefined;
      const value: unknown = entry.value;
      if (typeof value === "function") return undefined;
      if (value !== null && typeof value === "object") sources.add(value);
      values.push(value);
    }
    records.push({ source, prototype, fields, values });
  }
  if (key.type !== "stop" || key.time !== 0 || key.frame === undefined ||
      key.goal.reach !== "exact")
    return undefined;
  return (): boolean => {
    for (const { source, prototype, fields, values } of records) {
      if (Object.getPrototypeOf(source) !== prototype ||
          Object.getOwnPropertyNames(source).length !== fields.length)
        return false;
      for (let i: number = 0; i < fields.length; ++i) {
        const entry: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(source, fields[i]!);
        if (entry === undefined || !("value" in entry) || !Object.is(entry.value, values[i]))
          return false;
      }
    }
    return true;
  };
}
