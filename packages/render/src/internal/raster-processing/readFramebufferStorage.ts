import { AutoMovieGeometryMath } from "@automovie/geometry";
import type * as THREE from "three";

import type { IAutoMovieRenderFramebufferStorage } from "../../scene/viewer/IAutoMovieRenderFramebufferStorage";

/**
 * Mantissa and exponent bits of a floating-point channel by its total bits.
 * The channels of 10 and 11 bits have no sign: a negative value becomes zero.
 *
 * @reference OpenGL ES 3.0.6 specification, sections 2.1.2 to 2.1.4: 16-bit,
 *   unsigned 11-bit and unsigned 10-bit floating-point numbers.
 */
const FLOAT_CHANNELS: Readonly<
  Record<number, { readonly mantissa: number; readonly exponent: number }>
> = {
  10: { mantissa: 5, exponent: 5 },
  11: { mantissa: 6, exponent: 5 },
  16: { mantissa: 10, exponent: 5 },
  32: { mantissa: 23, exponent: 8 },
};

/**
 * Read what the colour attachment that is bound now can hold.
 *
 * The driver is asked for the attachment itself, so any format that a float
 * quad can be drawn into is described, whatever texture settings made it. The
 * framebuffer must be complete, because an encoding alone does not prove that
 * the selected face and level have storage. Refused are the attachments that
 * such a quad cannot fill with a picture: integer components, a missing colour
 * channel, and fewer than eight bits of a normalized colour channel, which
 * merge neighbouring levels of an 8-bit picture. Lost alpha and lost levels are
 * stated in the result, not refused.
 *
 * Nothing is bound, allocated or changed. The renderer's declared context may
 * be WebGL1, so its own member is asked for before the queries of WebGL2.
 *
 * @reference [OpenGL ES 3.0.6](https://registry.khronos.org/OpenGL/specs/es/3.0/es_spec_3.0.pdf),
 *   section 6.1.13. FRAMEBUFFER queries the draw binding. The default
 *   framebuffer names its back buffer BACK, while a user framebuffer
 *   names the first colour image COLOR_ATTACHMENT0.
 */
export function readFramebufferStorage(
  renderer: Pick<THREE.WebGLRenderer, "getContext">,
): IAutoMovieRenderFramebufferStorage {
  const gl: ReturnType<THREE.WebGLRenderer["getContext"]> =
    renderer.getContext();
  if (!("FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING" in gl))
    throw new Error(
      "Display destination encoding requires the public WebGL2 attachment-query profile.",
    );
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw new Error(
      "The selected display destination framebuffer is incomplete.",
    );
  const attachment: number = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) === null
    ? gl.BACK
    : gl.COLOR_ATTACHMENT0;
  const read = (parameter: number): number =>
    gl.getFramebufferAttachmentParameter(
      gl.FRAMEBUFFER,
      attachment,
      parameter,
    );
  const bits: readonly [number, number, number, number] = [
    read(gl.FRAMEBUFFER_ATTACHMENT_RED_SIZE),
    read(gl.FRAMEBUFFER_ATTACHMENT_GREEN_SIZE),
    read(gl.FRAMEBUFFER_ATTACHMENT_BLUE_SIZE),
    read(gl.FRAMEBUFFER_ATTACHMENT_ALPHA_SIZE),
  ];
  const component: number = read(gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE);
  const kind: "normalized" | "float" | undefined =
    component === gl.UNSIGNED_NORMALIZED
      ? "normalized"
      : component === gl.FLOAT
        ? "float"
        : undefined;
  if (kind === undefined)
    throw new Error(
      "Display destination components are incompatible with a float quad.",
    );
  const colour: readonly number[] = bits.slice(0, 3);
  if (colour.includes(0))
    throw new Error("The display destination lacks a colour channel.");
  if (kind === "normalized" && colour.some((size: number): boolean => size < 8))
    throw new Error(
      "Display destination requires at least eight unsigned-normalized bits in every colour channel.",
    );
  const encoding: number = read(gl.FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING);
  if (encoding !== gl.LINEAR && encoding !== gl.SRGB)
    throw new Error(
      "The selected display destination has no supported linear or sRGB color attachment.",
    );
  return {
    encoding: encoding === gl.SRGB ? "srgb" : "linear",
    kind,
    bits,
    step: Math.max(...colour.map((size: number): number => stepOf(kind, size))),
    alphaStep: bits[3] === 0 ? null : stepOf(kind, bits[3]),
    largest: Math.min(
      ...colour.map((size: number): number => {
        if (kind === "normalized") return 1;
        const { mantissa, exponent } = floatOf(size);
        const bias: number = AutoMovieGeometryMath.pow(2, exponent - 1) - 1;
        return (2 - AutoMovieGeometryMath.pow(2, -mantissa)) *
          AutoMovieGeometryMath.pow(2, bias);
      }),
    ),
  };
}

function stepOf(kind: "normalized" | "float", size: number): number {
  // Floating-point values below one are farthest apart in the last octave.
  return kind === "normalized"
    ? 1 / (AutoMovieGeometryMath.pow(2, size) - 1)
    : AutoMovieGeometryMath.pow(2, -floatOf(size).mantissa - 1);
}

function floatOf(size: number): (typeof FLOAT_CHANNELS)[number] {
  const found: (typeof FLOAT_CHANNELS)[number] | undefined =
    FLOAT_CHANNELS[size];
  if (found === undefined)
    throw new Error(
      `The display destination has a floating-point channel of ${size} bits, which WebGL2 does not define.`,
    );
  return found;
}
