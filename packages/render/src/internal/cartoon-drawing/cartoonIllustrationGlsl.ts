import type { ICartoonIllustration } from "./ICartoonIllustration";

/**
 * Add only the selected operations to the beauty program. Each adds constant
 * work per fragment, with one additional texture read for a MatCap. Use UV0
 * before morphing or skinning so adjacent pieces draw the same strokes.
 *
 * @reference [Three.js MatCap](https://github.com/mrdoob/three.js/blob/dev/src/renderers/shaders/ShaderLib/meshmatcap.glsl.js) for a normal lookup multiplying base RGB.
 * @reference [Real-Time Hatching](https://hhoppe.com/hatching.pdf) for anchoring strokes to a surface as its shade changes.
 * @reference [PBRT 3, §10.5](https://pbr-book.org/3ed-2018/Texture/Solid_and_Procedural_Texturing) for integrating periodic steps over a pixel footprint.
 */
export function cartoonIllustrationGlsl(
  uniforms: ICartoonIllustration.IUniforms,
  hatch: boolean,
): { declarations: string; paint: string } {
  const declarations: string[] = [];
  const paint: string[] = [];
  if (uniforms.automovieMatcap !== undefined) {
    declarations.push("uniform sampler2D automovieMatcap;");
    paint.push(`
  vec2 captureUv = 0.5 + cartoonNormal.xy * vec2( 0.5, -0.5 );
  outgoingLight = totalEmissiveRadiance + diffuseColor.rgb * texture( automovieMatcap, captureUv ).rgb;`);
  }
  if (uniforms.automovieToneIntervals !== undefined) {
    declarations.push("uniform float automovieToneIntervals;");
    paint.push(`
  outgoingLight = floor( saturate( outgoingLight ) * automovieToneIntervals + 0.5 ) / automovieToneIntervals;`);
  }
  const count: number = uniforms.automoviePalette?.value.length ?? 0;
  if (count !== 0) {
    declarations.push(`uniform vec3 automoviePalette[ ${count} ];`);
    paint.push(count === 1
      ? "  outgoingLight = automoviePalette[ 0 ];"
      : `  outgoingLight = automoviePalette[ min( ${count - 1}, int( saturate( luminance( outgoingLight ) ) * ${count}.0 ) ) ];`);
  }
  if (hatch || uniforms.automovieDotAxis !== undefined) declarations.push(GRID);
  if (hatch) {
    declarations.push(`varying vec2 vHatchUv;
uniform vec2 automovieHatchAxis;
uniform vec4 automovieHatchInk;`);
    paint.push(`
  vec2 hatchGrid = illustrationGrid( vHatchUv, automovieHatchAxis );
  float hatchDensity = automovieHatchInk.w * ( 1.0 - saturate( luminance( outgoingLight ) ) );
  vec2 strokes = illustrationStripes( hatchGrid, fwidth( hatchGrid ), hatchDensity );
  float inkShare = 1.0 - ( 1.0 - strokes.x ) * ( 1.0 - strokes.y );
  outgoingLight = mix( outgoingLight, automovieHatchInk.rgb, inkShare );`);
  }
  if (uniforms.automovieDotAxis !== undefined) {
    declarations.push(`uniform vec4 automoviePrintFrame;
uniform vec2 automovieDotAxis;
uniform vec4 automovieDotInk;
uniform float automovieDotRadius;`);
    paint.push(DOTS);
  }
  return { declarations: declarations.join("\n"), paint: paint.join("\n") };
}

/**
 * A stripe covers [0, density) of each period after centring the cell.
 * Subtract the integrals at both edges of the pixel. Fade to the mean
 * over the last octave before Nyquist, from four to two pixels per period.
 * A constant coordinate has zero width and takes its point value.
 */
const GRID: string = `
vec2 illustrationGrid( vec2 point, vec2 axis ) {
  return vec2( dot( point, axis ), dot( point, vec2( -axis.y, axis.x ) ) );
}
vec2 stripeIntegral( vec2 p, float density ) {
  return floor( p ) * density + min( fract( p ), vec2( density ) );
}
vec2 illustrationStripes( vec2 p, vec2 width, float density ) {
  vec2 centre = fract( p ) - 0.5 + 0.5 * density;
  vec2 area = stripeIntegral( centre + 0.5 * width, density ) - stripeIntegral( centre - 0.5 * width, density );
  vec2 value = vec2(
    width.x == 0.0 ? 1.0 - step( density, fract( centre.x ) ) : area.x / width.x,
    width.y == 0.0 ? 1.0 - step( density, fract( centre.y ) ) : area.y / width.y
  );
  return mix( saturate( value ), vec2( density ), smoothstep( vec2( 0.25 ), vec2( 0.5 ), width ) );
}
`;

/**
 * In the half-sum and half-difference coordinates, diamonds are squares.
 * One cell of that grid holds two disjoint squares of side r, at opposite
 * half-period offsets. Above half coverage draw the complementary holes.
 */
const DOTS: string = `
  vec2 page = gl_FragCoord.xy * automoviePrintFrame.xy + automoviePrintFrame.zw;
  vec2 printGrid = illustrationGrid( page, automovieDotAxis );
  vec2 diagonal = 0.5 * vec2( printGrid.x + printGrid.y, printGrid.x - printGrid.y );
  bool holes = automovieDotInk.w > 0.5;
  vec2 phase = diagonal + ( holes ? vec2( 0.0 ) : vec2( 0.5, 0.0 ) );
  vec2 diagonalWidth = fwidth( diagonal );
  vec2 firstDot = illustrationStripes( phase, diagonalWidth, automovieDotRadius );
  vec2 nextDot = illustrationStripes( phase + 0.5, diagonalWidth, automovieDotRadius );
  float dotArea = firstDot.x * firstDot.y + nextDot.x * nextDot.y;
  vec2 pixelGrid = fwidth( printGrid );
  float dotShare = mix( holes ? 1.0 - dotArea : dotArea, automovieDotInk.w,
    smoothstep( 0.25, 0.5, max( pixelGrid.x, pixelGrid.y ) ) );
  outgoingLight = mix( outgoingLight, automovieDotInk.rgb, dotShare );`;
