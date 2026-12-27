import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ITfliteModel } from "./ITfliteModel";
import type { ITfliteOperator } from "./ITfliteOperator";
import type { ITfliteOptions } from "./ITfliteOptions";
import type { ITfliteTensor } from "./ITfliteTensor";

/** `TensorType` of the schema for the values this reader holds. */
const FLOAT32: number = 0,
  FLOAT16: number = 1,
  INT32: number = 2;

/**
 * Read the main graph of a TensorFlow Lite file.
 *
 * The file is a FlatBuffer whose tables number their fields in the order of the
 * TensorFlow Lite FlatBuffer schema. Stored values may be float32, float16 or
 * int32. Quantized and sparse graphs are refused.
 *
 * @reference [TensorFlow](https://github.com/tensorflow/tensorflow): the Lite FlatBuffer schema field order
 * @param bytes The whole file.
 * @returns The graph.
 * @throws {Error} When the file is of another kind or stores other values.
 */
export function readTfliteModel(bytes: ArrayBuffer): ITfliteModel {
  const data: DataView = new DataView(bytes);
  function int(at: number): number {
    return data.getInt32(at, true);
  }
  function target(at: number): number {
    return at + data.getUint32(at, true);
  }
  function field(table: number, index: number): number {
    const vtable: number = table - int(table);
    const entry: number = 4 + 2 * index;
    const offset: number = entry < data.getUint16(vtable, true)
      ? data.getUint16(vtable + entry, true)
      : 0;
    return offset === 0 ? 0 : table + offset;
  }
  function scalar(table: number, index: number): number {
    const at: number = field(table, index);
    return at === 0 ? 0 : int(at);
  }
  function vector(
    table: number,
    index: number,
    read: (at: number) => number,
  ): number[] {
    const at: number = field(table, index);
    if (at === 0) return [];
    const start: number = target(at);
    return Array.from({ length: int(start) }, (_: unknown, i: number): number =>
      read(start + 4 + 4 * i),
    );
  }
  function block(table: number, index: number): Uint8Array<ArrayBuffer> {
    const at: number = field(table, index);
    if (at === 0) return new Uint8Array(0);
    const start: number = target(at);
    return new Uint8Array(bytes, start + 4, int(start));
  }
  function options(table: number): ITfliteOptions {
    function read(
      index: number,
      absent: number,
      value: (at: number) => number,
    ): number {
      const at: number = table === 0 ? 0 : field(table, index);
      return at === 0 ? absent : value(at);
    }
    return {
      byte: (index: number, absent: number): number =>
        read(index, absent, (at: number): number => data.getUint8(at)),
      int: (index: number, absent: number): number => read(index, absent, int),
      float: (index: number, absent: number): number =>
        read(index, absent, (at: number): number => data.getFloat32(at, true)),
    };
  }

  if (
    bytes.byteLength < 8 ||
    new TextDecoder().decode(new Uint8Array(bytes, 4, 4)) !== "TFL3"
  )
    throw new Error("The file is no TensorFlow Lite model of schema version 3");
  const model: number = target(0);
  const graph: number | undefined = vector(model, 2, target)[0];
  if (graph === undefined)
    throw new Error("The TensorFlow Lite model holds no graph");
  const buffers: number[] = vector(model, 4, target);

  const tensors: ITfliteTensor[] = vector(graph, 0, target).map((
    table: number,
    id: number,
  ): ITfliteTensor => {
    const shape: number[] = vector(table, 0, int);
    const buffer: number | undefined = buffers[scalar(table, 2)];
    // A buffer without content marks a tensor that the graph computes.
    const stored: Uint8Array<ArrayBuffer> = buffer === undefined ? new Uint8Array(0) : block(buffer, 0);
    if (stored.length === 0) return { shape, values: null };
    if (field(table, 6) !== 0)
      throw new Error(`Tensor ${id} of the TensorFlow Lite model is sparse`);
    const type: number = field(table, 1) === 0 ? FLOAT32 : data.getUint8(field(table, 1));
    // A typed array needs an aligned start, which a place inside the file may lack.
    const copy: ArrayBuffer = stored.slice().buffer;
    if (type === FLOAT32) return { shape, values: new Float32Array(copy) };
    if (type === INT32) return { shape, values: new Int32Array(copy) };
    if (type === FLOAT16)
      return { shape, values: Float32Array.from(new Uint16Array(copy), halfValue) };
    throw new Error(
      `Tensor ${id} of the TensorFlow Lite model stores type ${type}; only float32, float16 and int32 are read`,
    );
  });

  const codes: Pick<ITfliteOperator, "code" | "name">[] = vector(model, 1, target).map(
    (table: number): Pick<ITfliteOperator, "code" | "name"> => {
      // Files written before the codes outgrew one byte fill only the older field.
      const older: number = field(table, 0) === 0 ? 0 : data.getUint8(field(table, 0));
      return { code: Math.max(older, scalar(table, 3)), name: new TextDecoder().decode(block(table, 1)) };
    },
  );
  return {
    tensors,
    inputs: vector(graph, 1, int),
    outputs: vector(graph, 2, int),
    operators: vector(graph, 3, target).map(
      (table: number): ITfliteOperator => {
        const custom: Uint8Array<ArrayBuffer> = block(table, 5);
        return {
          ...codes[scalar(table, 0)]!,
          inputs: vector(table, 1, int),
          outputs: vector(table, 2, int),
          options: options(field(table, 4) === 0 ? 0 : target(field(table, 4))),
          custom: Array.from(
            { length: Math.floor(custom.length / 4) },
            (_: unknown, i: number): number => int(custom.byteOffset + 4 * i),
          ),
        };
      },
    ),
  };
}

/** Value of an IEEE 754 half precision number. */
function halfValue(bits: number): number {
  const sign: number = bits & 0x8000 ? -1 : 1;
  const exponent: number = (bits >> 10) & 0x1f;
  const fraction: number = bits & 0x3ff;
  if (exponent === 0)
    return sign *
    fraction *
    AutoMovieGeometryMath.pow(2, -24);
  if (exponent === 0x1f) return fraction === 0 ? sign * Infinity : NaN;
  return sign *
    (1 +
    fraction / 1024) *
    AutoMovieGeometryMath.pow(2, exponent - 15);
}
