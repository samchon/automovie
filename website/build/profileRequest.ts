import { isProxy } from "node:util/types";

/** Read only own data properties of a known record. Never ask a proxy for its descriptor. */
export function profileField(value: unknown, name: string): unknown {
  if (value === null || typeof value !== "object" || isProxy(value)) return undefined;
  return Object.getOwnPropertyDescriptor(value, name)?.value;
}

/** An opaque family might activate the owner's bypass. Never probe it. */
export function profileBypass(args: readonly unknown[]): boolean | undefined {
  if (args[3] !== undefined || args[4] !== undefined) return true;
  const goal: unknown = args[1];
  if (goal === null || typeof goal !== "object" || isProxy(goal)) return;
  const family: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(goal, "family");
  if (family !== undefined)
    return Object.hasOwn(family, "value") ? family.value !== undefined : undefined;
  const prototype: unknown = Object.getPrototypeOf(goal);
  return prototype === Object.prototype || prototype === null ? false : undefined;
}

/**
 * Encode a prepared reader's immutable operands for exact comparison in that binding.
 *
 * Preserve data-property order except for geometry compared by the projection
 * owner's sorted fields. A live continuation, accessor, exotic prototype or
 * cycle makes the request unclassified. Never pass a template context here.
 * A track's prepared body is already part of its binding.
 */
function profileRequest(
  intern: (record: string) => number | undefined,
  binding: string,
  operands: readonly unknown[],
  track?: object,
  geometric: boolean = false,
): string | null | undefined {
  const active: Set<object> = new Set();
  const parts: string[] = [binding];
  let remaining: number = 4096;
  let overflow: boolean = false;
  function encode(value: unknown, depth: number): boolean {
    if (--remaining < 0 || depth > 32) {
      overflow = true;
      return false;
    }
    if (value === null || value === undefined || typeof value === "boolean") {
      parts.push(String(value));
    } else if (typeof value === "string") {
      parts.push(JSON.stringify(value));
    } else if (typeof value === "number") {
      parts.push(Object.is(value, -0) ? "-0" : String(value));
    } else {
      if (typeof value !== "object" || isProxy(value) || active.has(value)) return false;
      const prototype: unknown = Object.getPrototypeOf(value);
      if (Array.isArray(value) ? prototype !== Array.prototype :
        prototype !== Object.prototype && prototype !== null) return false;
      if (Object.getOwnPropertySymbols(value).length) return false;
      const names: string[] = Object.getOwnPropertyNames(value);
      if (names.length > remaining) {
        overflow = true;
        return false;
      }
      const start: number = parts.length;
      parts.push(Array.isArray(value) ? "[" : prototype === null ? "null{" : "{");
      active.add(value);
      for (const name of geometric ? names.sort() : names) {
        const field: PropertyDescriptor = Object.getOwnPropertyDescriptor(value, name)!;
        if (!Object.hasOwn(field, "value")) return false;
        if (value === track && name === "body") continue;
        parts.push(JSON.stringify(name));
        if (!encode(field.value, depth + 1)) return false;
      }
      active.delete(value);
      // Parent keys refer to the exact child record. A hundred poses that
      // share a joint no longer retain a hundred copies of its property names.
      const id: number | undefined = intern(parts.splice(start).join(","));
      if (id === undefined) {
        overflow = true;
        return false;
      }
      parts.push("#" + id);
    }
    return true;
  }
  return encode(operands, 0) ? parts.join(",") : overflow ? null : undefined;
}

/** Per-case request identity with an explicit distinction between opaque and oversized inputs. */
interface IProfileRequests {
  project(reader: object, args: readonly unknown[]): void;
  key(operation: string, args: unknown[], projector?: object): string | null | undefined;
}

/** Share a binding across fresh projector closures over the same immutable prepared rig. */
export function prepareProfileRequests(): IProfileRequests {
  const rigs: WeakMap<object, number> = new WeakMap();
  const projectors: WeakMap<object, string> = new WeakMap();
  const records: Map<string, number> = new Map();
  const added: string[] = [];
  let next: number = 0;
  let remaining: number = 8 * 1024 * 1024;

  function intern(record: string): number | undefined {
    const found: number | undefined = records.get(record);
    if (found !== undefined) return found;
    if (record.length > remaining || records.size >= 65536) return;
    const id: number = records.size;
    records.set(record, id);
    added.push(record);
    remaining -= record.length;
    return id;
  }

  function rig(body: unknown): number | undefined {
    if (body === null || typeof body !== "object" || isProxy(body)) return undefined;
    let scope: number | undefined = rigs.get(body);
    if (scope === undefined) rigs.set(body, scope = next++);
    return scope;
  }

  function project(reader: object, args: readonly unknown[]): void {
    const scope: number | undefined = rig(args[0]);
    if (scope !== undefined && typeof args[1] === "string" &&
      (args[2] === undefined || typeof args[2] === "string"))
      projectors.set(reader, JSON.stringify([scope, args[1], args[2] ?? "ordinary"]));
  }

  function encode(operation: string, args: unknown[], projector?: object): string | null | undefined {
    if (operation === "lookup" && projector !== undefined) {
      const scope: string | undefined = projectors.get(projector);
      if (scope === undefined || args[3] !== undefined || args[4] !== undefined ||
        args[5] !== undefined || profileField(args[1], "family") !== undefined) return;
      return profileRequest(intern, scope, [args[0], args[1], args[2]], undefined, true);
    }
    if (operation === "prepareHumanLimbTrackResult") {
      const track: unknown = args[0];
      const scope: number | undefined = rig(profileField(track, "body"));
      if (scope !== undefined && typeof track === "object" && track !== null)
        return profileRequest(intern, "track/" + scope, args, track);
    }
    if (operation === "sameHumanEntryRates") {
      const fields: unknown[] = [];
      for (const entry of args) {
        for (const name of ["pose", "velocity", "acceleration", "feet"]) {
          const field: unknown = profileField(entry, name);
          if (field === undefined) return;
          fields.push(field);
        }
      }
      return profileRequest(intern, "entry", fields);
    }
    return undefined;
  }

  function key(operation: string, args: unknown[], projector?: object): string | null | undefined {
    const result: string | null | undefined = encode(operation, args, projector);
    // A late accessor, callback or depth limit must not exhaust the budget
    // for the next ordinary request through its successfully encoded prefix.
    if (typeof result !== "string")
      for (const record of added) {
        records.delete(record);
        remaining += record.length;
      }
    added.length = 0;
    return result;
  }

  return { project, key };
}
