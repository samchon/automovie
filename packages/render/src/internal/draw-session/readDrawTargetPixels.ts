import type { IDrawDownsampler } from "./IDrawDownsampler";
import type { IDrawPixelPackContext } from "./IDrawPixelPackContext";
import { waitDrawFence } from "./waitDrawFence";

/**
 * Start reading the bound framebuffer's top `width` x `height` RGBA pixels
 * into `out` through a pooled `PIXEL_PACK_BUFFER`: `UNSIGNED_BYTE` for a
 * `Uint8Array` and `HALF_FLOAT` for a `Uint16Array`.
 *
 * The `readPixels` copy and its fence are queued before this returns, so the
 * caller may change the framebuffer binding and keep working while the GPU
 * finishes. A pack buffer is taken from the downsampler's pool, or allocated
 * when every one is lent, and returned once its bytes are copied out. A
 * refused submission retires its buffer instead of returning it to the pool.
 *
 * @returns The pixel buffer, once the GPU has written it.
 * @see https://registry.khronos.org/webgl/specs/latest/2.0/
 */
export function readDrawTargetPixels<TOut extends Uint8Array | Uint16Array>(
  downsampler: IDrawDownsampler,
  context: IDrawPixelPackContext,
  width: number,
  height: number,
  out: TOut,
): Promise<TOut> {
  const bytes: number = out.byteLength;
  const isDeep: boolean = out instanceof Uint16Array;
  const type: number = isDeep
    ? (context.HALF_FLOAT ?? HALF_FLOAT_TYPE)
    : context.UNSIGNED_BYTE;
  const pool: WebGLBuffer[] = isDeep
    ? (downsampler.deepPacks ??= [])
    : downsampler.packs;
  const currentBytes: number = isDeep
    ? (downsampler.deepPackBytes ?? 0)
    : downsampler.packBytes;
  if (currentBytes !== bytes) {
    for (const pack of pool.splice(0)) context.deleteBuffer(pack);
    if (isDeep) downsampler.deepPackBytes = bytes;
    else downsampler.packBytes = bytes;
  }
  const reused: WebGLBuffer | undefined = pool.pop();
  const pack: WebGLBuffer = reused ?? context.createBuffer();
  let sync: WebGLSync | null = null;
  try {
    context.bindBuffer(context.PIXEL_PACK_BUFFER, pack);
    if (reused === undefined)
      context.bufferData(context.PIXEL_PACK_BUFFER, bytes, context.STREAM_READ);
    context.readPixels(
      0,
      0,
      width,
      height,
      context.RGBA,
      type,
      0,
    );
    sync = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (sync === null)
      throw new Error("The GPU refused a fence for a draw readback");
    context.flush();
  } catch (error) {
    if (sync !== null) context.deleteSync(sync);
    context.deleteBuffer(pack);
    throw error;
  } finally {
    context.bindBuffer(context.PIXEL_PACK_BUFFER, null);
  }
  const fence: WebGLSync = sync;
  return waitDrawFence(context, fence)
    .then((): TOut => {
      try {
        context.bindBuffer(context.PIXEL_PACK_BUFFER, pack);
        context.getBufferSubData(context.PIXEL_PACK_BUFFER, 0, out);
        return out;
      } finally {
        context.bindBuffer(context.PIXEL_PACK_BUFFER, null);
      }
    })
    .finally((): void => {
      context.deleteSync(fence);
      release(downsampler, context, pack, bytes, isDeep);
    });
}

/** WebGL2 `gl.HALF_FLOAT` enum constant (0x140B). */
const HALF_FLOAT_TYPE: number = 0x140b;

function release(
  downsampler: IDrawDownsampler,
  context: IDrawPixelPackContext,
  pack: WebGLBuffer,
  bytes: number,
  isDeep: boolean,
): void {
  const pool: WebGLBuffer[] = isDeep
    ? (downsampler.deepPacks ??= [])
    : downsampler.packs;
  const currentBytes: number = isDeep
    ? (downsampler.deepPackBytes ?? 0)
    : downsampler.packBytes;
  if (downsampler.disposed || currentBytes !== bytes)
    context.deleteBuffer(pack);
  else pool.push(pack);
}
