import type { ITfliteFixtureOperator } from "./ITfliteFixtureOperator";
import type { ITfliteFixtureTensor } from "./ITfliteFixtureTensor";

/**
 * Write a TensorFlow Lite file with one graph, for tests of its reader.
 *
 * Every table keeps four bytes for each field, which a FlatBuffer allows.
 */
export function encodeTfliteModel(model: {
  tensors: ITfliteFixtureTensor[];
  inputs: number[];
  outputs: number[];
  operators: ITfliteFixtureOperator[];
}): ArrayBuffer {
  const types: (number | string)[] = [...new Set(model.operators.map(({ type }: ITfliteFixtureOperator) => type))];
  const stored: ITfliteFixtureTensor[] = model.tensors.filter(({ data }: ITfliteFixtureTensor): boolean => data !== undefined);
  const root: ITable = {
    0: { int: 3 },
    1: {
      list: types.map((type: number | string): ITable =>
        typeof type === "string"
          ? { 0: { byte: 32 }, 1: { bytes: new TextEncoder().encode(type) }, 3: { int: 32 } }
          : { 0: { byte: Math.min(type, 127) }, 3: { int: type } },
      ),
    },
    2: {
      list: [{
        0: {
          list: model.tensors.map((tensor: ITfliteFixtureTensor): ITable => ({
            0: { ints: tensor.shape },
            1: { byte: typeOf(tensor.data) },
            2: { int: stored.indexOf(tensor) + 1 },
          })),
        },
        1: { ints: model.inputs },
        2: { ints: model.outputs },
        3: {
          list: model.operators.map((step: ITfliteFixtureOperator): ITable => ({
            0: { int: types.indexOf(step.type) },
            1: { ints: step.inputs },
            2: { ints: step.outputs },
            ...optionsOf(step),
          })),
        },
      }],
    },
    // Buffer 0 is empty by convention and marks computed tensors.
    4: {
      list: [
        {},
        ...stored.map(({ data }: ITfliteFixtureTensor): ITable => ({
          0: { bytes: new Uint8Array(data!.buffer, data!.byteOffset, data!.byteLength) },
        })),
      ],
    },
  };

  const file: number[] = [0, 0, 0, 0, ...new TextEncoder().encode("TFL3")];
  function int(value: number): number {
    const at: number = file.length;
    file.push(...new Uint8Array(Int32Array.of(value).buffer));
    return at;
  }
  function patch(at: number, target: number): void {
    file.splice(at, 4, ...new Uint8Array(Int32Array.of(target - at).buffer));
  }
  function align(): void {
    while (file.length % 4 !== 0) file.push(0);
  }
  function write(value: Reference): number {
    align();
    if ("table" in value) return table(value.table);
    if ("ints" in value) {
      const at: number = int(value.ints.length);
      value.ints.forEach(int);
      return at;
    }
    if ("bytes" in value) {
      const at: number = int(value.bytes.length);
      for (const byte of value.bytes) file.push(byte);
      return at;
    }
    const at: number = int(value.list.length);
    const places: number[] = value.list.map((): number => int(0));
    for (const [i, entry] of value.list.entries()) patch(places[i]!, write({ table: entry }));
    return at;
  }
  function table(fields: ITable): number {
    const entries: [number, Value][] = Object.entries(fields).map(([index, value]) => [Number(index), value]);
    const slots: number = Math.max(-1, ...entries.map(([index]) => index)) + 1;
    const offsets: Uint16Array = new Uint16Array(slots + 2);
    offsets[0] = 4 + 2 * slots;
    offsets[1] = 4 + 4 * entries.length;
    for (const [i, [index]] of entries.entries()) offsets[index + 2] = 4 + 4 * i;
    const start: number = file.length;
    file.push(...new Uint8Array(offsets.buffer));
    align();
    const at: number = int(file.length - start);
    const places: number[] = entries.map(([, value]) => {
      if ("int" in value) return int(value.int);
      if ("byte" in value) return int(value.byte);
      if ("float" in value) return int(new Int32Array(Float32Array.of(value.float).buffer)[0]!);
      return int(0);
    });
    for (const [i, [, value]] of entries.entries())
      if ("table" in value || "ints" in value || "bytes" in value || "list" in value) patch(places[i]!, write(value));
    return at;
  }
  patch(0, table(root));
  return Uint8Array.from(file).buffer;
}

/** The fields for the options, absent when the operator has none. */
function optionsOf({ options, custom }: ITfliteFixtureOperator): ITable {
  const fields: ITable = {};
  if (options !== undefined) {
    const table: ITable = {};
    for (const [index, value] of Object.entries(options))
      table[Number(index)] = typeof value === "number" ? { int: value } : value;
    fields[4] = { table };
  }
  if (custom !== undefined) fields[5] = { bytes: new Uint8Array(Int32Array.from(custom).buffer) };
  return fields;
}

type Reference = { table: ITable } | { ints: number[] } | { bytes: Uint8Array } | { list: ITable[] };
type Value = { int: number } | { byte: number } | { float: number } | Reference;
interface ITable {
  [field: number]: Value;
}

/** `TensorType` of the schema. */
function typeOf(data: ITfliteFixtureTensor["data"]): number {
  if (data instanceof Uint16Array) return 1;
  if (data instanceof Int32Array) return 2;
  return data instanceof Int8Array ? 9 : 0;
}
