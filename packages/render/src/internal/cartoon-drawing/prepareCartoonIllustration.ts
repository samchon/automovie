import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieRenderStyleIllustration,
} from "@automovie/interface";
import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IMaterialInputContext } from "../material-textures/IMaterialInputContext";
import { CARTOON_ILLUSTRATIONS } from "./CARTOON_ILLUSTRATIONS";
import type { ICartoonIllustration } from "./ICartoonIllustration";

/**
 * Resolve the image once through the shot's resolver and prepare each pattern
 * in its authored frame. Like diffuse stops, a palette reserves at most eight
 * colour uniforms. An unusable operation leaves the remaining ones in order.
 */
export function prepareCartoonIllustration(
  target: THREE.MeshPhysicalMaterial,
  paint: IAutoMovieRenderStyleIllustration,
  { texture }: IMaterialInputContext,
): void {
  const matcap: THREE.Texture | null = texture(paint.matcap, "srgb");
  const hatch: IPreparedPattern | undefined = pattern("hatch");
  const dots: IPreparedPattern | undefined = pattern("dots");
  let { palette, levels, detail }: IAutoMovieRenderStyleIllustration = paint;
  if (palette !== undefined && (palette.length < 1 || palette.length > 8)) {
    fault("palette", "one to eight colours", palette.length);
    palette = undefined;
  }
  if (levels !== undefined && (levels < 2 || levels % 1 !== 0)) {
    fault("levels", "at least two whole levels", levels);
    levels = undefined;
  }
  if (detail !== undefined && (detail < 0 || detail > 8)) {
    fault("detail", "zero to eight line widths", detail);
    detail = undefined;
  }
  const uniforms: ICartoonIllustration.IUniforms = {
    ...(matcap === null ? {} : { automovieMatcap: { value: matcap } }),
    ...(palette === undefined ? {} : {
      automoviePalette: {
        value: palette.map(({ r, g, b }: IAutoMovieColor): THREE.Color =>
          new THREE.Color(r, g, b)),
      },
    }),
    ...(levels === undefined ? {} : {
      automovieToneIntervals: { value: levels - 1 },
    }),
    ...(hatch === undefined ? {} : {
      automovieHatchAxis: { value: hatch.axis },
      automovieHatchInk: { value: hatch.ink },
    }),
    ...(dots === undefined ? {} : {
      automovieDotAxis: { value: dots.axis },
      automovieDotInk: { value: dots.ink },
      // A diamond of radius r occupies 2r² of a cell. Above half coverage
      // the unpainted corners together make the smaller diamond instead.
      automovieDotRadius: {
        value: Math.sqrt(0.5 * Math.min(dots.ink.w, 1 - dots.ink.w)),
      },
    }),
  };
  if (detail === undefined && Object.keys(uniforms).length === 0) return;
  const revision: string = [
    "paint", matcap !== null, levels !== undefined, palette?.length ?? 0,
    dots !== undefined, detail === 0,
  ].join(" ");
  CARTOON_ILLUSTRATIONS.set(target, {
    revision,
    ...(detail === undefined ? {} : { detail }),
    uniforms,
  });

  function pattern(key: "hatch" | "dots"): IPreparedPattern | undefined {
    const marks: IAutoMovieRenderStyleIllustration.IPattern | undefined = paint[key];
    if (marks === undefined || marks.coverage === 0) return undefined;
    const { spacing, angleDeg, coverage, color }: typeof marks = marks;
    // Detect overflow or underflow in the binary32 frequency sent to the GPU.
    const frequency: number = Math.fround(1 / spacing);
    if (frequency <= 0 || frequency === Infinity) {
      fault(
        `${key}.spacing`,
        "a positive spacing with a GPU-readable frequency",
        spacing,
      );
      return undefined;
    }
    if (coverage < 0 || coverage > 1) {
      fault(`${key}.coverage`, "a share from zero to one", coverage);
      return undefined;
    }
    const angle: number = ((angleDeg % 360) * Math.PI) / 180;
    return {
      axis: new THREE.Vector2(
        AutoMovieGeometryMath.cos(angle) / spacing,
        AutoMovieGeometryMath.sin(angle) / spacing,
      ),
      ink: new THREE.Vector4(
        color?.r ?? 0,
        color?.g ?? 0,
        color?.b ?? 0,
        coverage,
      ),
    };
  }

  function fault(field: string, expected: string, value: number): void {
    setDrawFault(target, {
      code: "cartoon-illustration-invalid",
      about: field,
      message: `illustration.${field} needs ${expected}, received ${value}. This operation is omitted.`,
    });
  }
}

interface IPreparedPattern {
  readonly axis: THREE.Vector2;
  readonly ink: THREE.Vector4;
}
