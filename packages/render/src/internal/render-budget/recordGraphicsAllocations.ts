import type { IAutoMovieRenderAllocations } from "../../renderBudgetPreflight/IAutoMovieRenderAllocations";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IGraphicsFormats } from "./IGraphicsFormats";
import type { IGraphicsImage } from "./IGraphicsImage";
import type { IGraphicsStorage } from "./IGraphicsStorage";
import { readGraphicsFormats } from "./readGraphicsFormats";

/**
 * Record what a WebGL2 context allocates from now on, by wrapping the calls
 * that bind, size and delete its objects.
 *
 * The record follows the bindings itself, since a question to the driver would
 * stall the GPU. It knows no library, pass or material: whoever allocates
 * through the context is counted. Wrap the context before a renderer takes it.
 *
 * @reference Khronos Group, "WebGL 2.0 Specification", 3.7.1 and 3.7.5 to 3.7.6
 *   for the calls that allocate; "OpenGL ES 3.0.6", 3.8.10.4 for the levels
 */
export function recordGraphicsAllocations(
  gl: WebGL2RenderingContext,
): IAutoMovieRenderAllocations {
  const formats: IGraphicsFormats = readGraphicsFormats(gl);
  const stored: Map<object, IGraphicsStorage> = new Map();
  const bound: Map<string, object> = new Map();
  let unit: number = gl.TEXTURE0;
  let vertexArray: object | null = null;
  // An index buffer is bound to the vertex array and not to the context.
  const indices: Map<object | null, object | null> = new Map();

  const undo: (() => void)[] = [];
  function follow(
    name: string,
    note: (args: readonly unknown[]) => void,
  ): void {
    const calls: Record<string, unknown> = gl as unknown as Record<string, unknown>;
    const original: (...args: unknown[]) => unknown =
      calls[name] as (...args: unknown[]) => unknown;
    const descriptor = Object.getOwnPropertyDescriptor(calls, name);
    try {
      calls[name] = (...args: unknown[]): unknown => {
        const result: unknown = original.apply(gl, args);
        note(args);
        return result;
      };
      undo.push((): void => {
        if (descriptor) Object.defineProperty(calls, name, descriptor);
        else delete calls[name];
      });
    } catch (error) {
      restoreRenderModeState(undo.reverse(), { error });
    }
  }
  function bind(key: string, handle: unknown): void {
    if (handle === null || handle === undefined) bound.delete(key);
    else bound.set(key, handle as object);
  }
  function open(
    handle: object | null | undefined,
    type: IGraphicsStorage["type"],
  ): IGraphicsStorage | null {
    if (handle === null || handle === undefined) return null;
    let storage: IGraphicsStorage | undefined = stored.get(handle);
    if (storage === undefined) {
      storage = { type, images: new Map(), bytes: 0 };
      stored.set(handle, storage);
    }
    return storage;
  }
  /** Each face of a cube is a target of its own over one bound texture. */
  function faceOf(target: number): number {
    const face: number = target - gl.TEXTURE_CUBE_MAP_POSITIVE_X;
    return face >= 0 && face < 6 ? face : 0;
  }
  function textureOf(target: number): IGraphicsStorage | null {
    const face: number = target - gl.TEXTURE_CUBE_MAP_POSITIVE_X;
    return open(
      bound.get(
        `${unit}:${face >= 0 && face < 6 ? gl.TEXTURE_CUBE_MAP : target}`,
      ),
      "texture",
    );
  }
  function level(target: number, at: number, image: IGraphicsImage): void {
    textureOf(target)?.images.set(`${faceOf(target)}:${at}`, image);
  }
  /** Halve a base image down its levels; only a volume halves its depth. */
  function fill(
    storage: IGraphicsStorage,
    face: number,
    base: IGraphicsImage,
    levels: number,
    volume: boolean,
  ): void {
    for (
      let at: number = 0, divisor: number = 1;
      at < levels;
      ++at, divisor *= 2
    )
      storage.images.set(`${face}:${at}`, {
        ...base,
        width: Math.max(1, Math.floor(base.width / divisor)),
        height: Math.max(1, Math.floor(base.height / divisor)),
        count: volume ? Math.max(1, Math.floor(base.count / divisor)) : base.count,
      });
  }
  function store(args: readonly unknown[], count: number): void {
    const [target, levels, format, width, height] = args as number[];
    const storage: IGraphicsStorage | null = textureOf(target!);
    if (storage === null) return;
    const faces: number = target === gl.TEXTURE_CUBE_MAP ? 6 : 1;
    for (let face: number = 0; face < faces; ++face)
      fill(
        storage,
        face,
        { format: format!, type: null, width: width!, height: height!, count },
        levels!,
        target === gl.TEXTURE_3D,
      );
  }
  function sample(args: readonly number[], samples: number): void {
    const [, format, width, height] = args;
    open(bound.get("renderbuffer"), "renderbuffer")?.images.set("0:0", {
      format: format!,
      type: null,
      width: width!,
      height: height!,
      count: Math.max(1, samples),
    });
  }

  follow("activeTexture", ([slot]): void => {
    unit = slot as number;
  });
  follow("bindTexture", ([target, handle]): void =>
    bind(`${unit}:${target as number}`, handle),
  );
  follow("bindRenderbuffer", ([, handle]): void =>
    bind("renderbuffer", handle),
  );
  follow("bindVertexArray", ([handle]): void => {
    vertexArray = (handle ?? null) as object | null;
  });
  follow("bindBuffer", ([target, handle]): void => {
    if (target === gl.ELEMENT_ARRAY_BUFFER)
      indices.set(vertexArray, (handle ?? null) as object | null);
    else bind(`buffer:${target as number}`, handle);
  });
  for (const name of ["bindBufferBase", "bindBufferRange"])
    follow(name, ([target, , handle]): void => bind(`buffer:${target as number}`, handle));

  follow("texStorage2D", (args): void => store(args, 1));
  follow("texStorage3D", (args): void => store(args, args[5] as number));
  follow("texImage2D", (args): void => {
    const [target, at, format] = args as number[];
    if (args.length > 6) {
      const [, , , width, height, , , type] = args as number[];
      level(target!, at!, { format: format!, type: type!, width: width!, height: height!, count: 1 });
      return;
    }
    // The short form takes its size from the picture; a video states it apart.
    const source = args[5] as {
      width: number;
      height: number;
      videoWidth?: number;
      videoHeight?: number;
      displayWidth?: number;
      displayHeight?: number;
    };
    level(target!, at!, {
      format: format!,
      type: args[4] as number,
      width: source.videoWidth ?? source.displayWidth ?? source.width,
      height: source.videoHeight ?? source.displayHeight ?? source.height,
      count: 1,
    });
  });
  follow("texImage3D", (args): void => {
    const [target, at, format, width, height, depth, , , type] = args as number[];
    level(target!, at!, {
      format: format!,
      type: type!,
      width: width!,
      height: height!,
      count: depth!,
    });
  });
  follow("compressedTexImage2D", (args): void => {
    const [target, at, format, width, height] = args as number[];
    level(target!, at!, {
      format: format!,
      type: null,
      width: width!,
      height: height!,
      count: 1,
    });
  });
  follow("compressedTexImage3D", (args): void => {
    const [target, at, format, width, height, depth] = args as number[];
    level(target!, at!, {
      format: format!,
      type: null,
      width: width!,
      height: height!,
      count: depth!,
    });
  });
  follow("copyTexImage2D", (args): void => {
    const [target, at, format, , , width, height] = args as number[];
    level(target!, at!, {
      format: format!,
      type: gl.UNSIGNED_BYTE,
      width: width!,
      height: height!,
      count: 1,
    });
  });
  follow("generateMipmap", ([target]): void => {
    const storage: IGraphicsStorage | null = textureOf(target as number);
    if (storage === null) return;
    const volume: boolean = target === gl.TEXTURE_3D;
    for (let face: number = 0; face < 6; ++face) {
      const base: IGraphicsImage | undefined = storage.images.get(`${face}:0`);
      if (base === undefined) continue;
      const side: number = Math.max(base.width, base.height, volume ? base.count : 1);
      // Fixed storage is not enlarged; its levels stand already.
      if (storage.images.has(`${face}:1`)) continue;
      fill(storage, face, base, 32 - Math.clz32(side), volume);
    }
  });
  follow("renderbufferStorage", (args): void => sample(args as number[], 1));
  follow("renderbufferStorageMultisample", (args): void => {
    const [target, samples, ...rest] = args as number[];
    sample([target!, ...rest], samples!);
  });
  /** The bytes a source gives from its offset on; a view without elements counts bytes. */
  function readSourceBytes(
    source: ArrayBufferLike | (ArrayBufferView & { readonly BYTES_PER_ELEMENT?: number }),
    offset: number,
    length: number,
  ): number {
    const element: number =
      "BYTES_PER_ELEMENT" in source ? (source.BYTES_PER_ELEMENT ?? 1) : 1;
    return length > 0 ? length * element : source.byteLength - offset * element;
  }
  follow("bufferData", ([target, data, , offset, length]): void => {
    const handle: object | null | undefined =
      target === gl.ELEMENT_ARRAY_BUFFER
        ? indices.get(vertexArray)
        : bound.get(`buffer:${target as number}`);
    const storage: IGraphicsStorage | null = open(handle, "buffer");
    if (storage === null) return;
    storage.bytes =
      typeof data === "number"
        ? data
        : data === null || data === undefined
          ? 0
          : readSourceBytes(
              data as ArrayBufferView,
              (offset as number | undefined) ?? 0,
              (length as number | undefined) ?? 0,
            );
  });
  for (const kind of ["Texture", "Renderbuffer", "Buffer"])
    follow(`delete${kind}`, ([handle]): void => {
      if (handle === null || handle === undefined) return;
      stored.delete(handle as object);
      for (const [key, value] of bound) if (value === handle) bound.delete(key);
    });
  follow("deleteVertexArray", ([handle]): void => {
    indices.delete(handle as object | null);
    if (vertexArray === handle) vertexArray = null;
  });

  function describe(
    [handle, storage]: [object, IGraphicsStorage],
  ): IAutoMovieRenderAllocations.IAllocation {
    if (storage.type === "buffer")
      return { handle, type: "buffer", bytes: storage.bytes, text: "buffer" };
    let bytes: number | null = 0;
    for (
      const { format, type, width, height, count } of
      storage.images.values()
    ) {
      const one: number | null = formats.bytes(format, type, width, height);
      bytes = one === null || bytes === null ? null : bytes + one * count;
    }
    const [base] = storage.images.values();
    return {
      handle,
      type: storage.type,
      bytes,
      text:
        base === undefined
          ? storage.type
          : `${storage.type} ${formats.name(base.format)} ${base.width}x${base.height}${base.count === 1 ? "" : `x${base.count}`}`,
    };
  }
  return {
    list: (): IAutoMovieRenderAllocations.IAllocation[] =>
      [...stored].map(describe),
    clear: (): void => {
      stored.clear();
      bound.clear();
      indices.clear();
      vertexArray = null;
      unit = gl.TEXTURE0;
    },
  };
}
