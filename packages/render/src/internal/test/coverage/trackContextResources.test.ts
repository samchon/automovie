import assert from "node:assert/strict";
import { test } from "vitest";

import type { IContextResourceTracker } from "./IContextResourceTracker";
import { trackContextResources } from "./trackContextResources";

/** A context whose calls lie on its prototype, as a browser's do. */
class Context {
  public createTexture(): object { return {}; }
  public deleteTexture(_handle: object | null): void {}
  public createBuffer(): object { return {}; }
  public deleteBuffer(_handle: object | null): void {}
  public createFramebuffer(): object | null { return null; }
  public deleteFramebuffer(_handle: object | null): void {}
  public createProgram(): object { return {}; }
  public deleteProgram(_handle: object | null): void {}
  public createRenderbuffer(): object { return {}; }
  public deleteRenderbuffer(_handle: object | null): void {}
  public createVertexArray(): object { return {}; }
  public deleteVertexArray(_handle: object | null): void {}
}

test("counts what stays alive, once for each handle, and gives the calls back", (): void => {
  const gl: Context = new Context();
  const old: object = gl.createBuffer();
  const tracker: IContextResourceTracker = trackContextResources(gl as unknown as WebGL2RenderingContext);
  const texture: object = gl.createTexture();
  gl.createTexture();
  gl.createFramebuffer();
  gl.deleteTexture(texture);
  gl.deleteTexture(texture);
  gl.deleteTexture(null);
  gl.deleteBuffer(old);
  assert.equal(tracker.created(), 2);
  assert.deepEqual([tracker.live().Texture, tracker.live().Buffer, tracker.live().Framebuffer], [1, -1, 0]);
  tracker.stop();
  gl.createTexture();
  assert.equal(tracker.created(), 2);
  assert.deepEqual(Object.keys(gl), []);
});
