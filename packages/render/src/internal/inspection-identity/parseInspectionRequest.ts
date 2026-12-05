import type {
  AutoMovieInspectionShade,
  IAutoMovieInspectionColorAssignment,
  IAutoMovieInspectionGrid,
  IAutoMovieInspectionPickPoint,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionUnderlay,
  IAutoMovieInspectionUnderlayCorners,
  IAutoMovieInspectionUnderlayPins,
  IAutoMovieSectionPlane,
  IAutoMovieVector3,
} from "@automovie/interface";
import { readInspectionNumber } from "./readInspectionNumber";
import { readInspectionVector } from "./readInspectionVector";

/**
 * Read an inspection request from named text values, the form both a page
 * address and a command line supply.
 *
 * `read` returns the text of a key, or null or undefined when the key is
 * absent. A key that is present without a value reads as the empty string,
 * which turns a switch on. `AutoMovieRenderInspectionKeys` lists every key
 * read, and `formatInspectionRequest` writes a request back as these values.
 *
 * | Key             | Text                                                                                                                                                                                                                                                                                    | Absent             |
 * | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
 * | `parts`, `hide` | Path patterns separated by commas                                                                                                                                                                                                                                                       | No pattern         |
 * | `shade`         | `beauty`, `depth`, `mask`, `normal`, `outline`, `pose`, `albedo`, `clay` or `faces`                                                                                                                                                                                                     | `beauty`           |
 * | `surface`       | A switch                                                                                                                                                                                                                                                                                | On                 |
 * | `marks`         | Kind patterns separated by commas, such as `curve/section,defect`                                                                                                                                                                                                                       | No mark            |
 * | `sliver`        | A positive aspect limit                                                                                                                                                                                                                                                                 | No sliver measured |
 * | `section`       | `x:0.2` cuts away everything beyond x = 0.2 m, `-x:0.2` everything before it, likewise `y` and `z`; or `px,py,pz:nx,ny,nz`, a point in metres and the direction cut away                                                                                                                | No cut             |
 * | `xray`          | A switch                                                                                                                                                                                                                                                                                | Off                |
 * | `stroke`        | A positive width in output pixels                                                                                                                                                                                                                                                       | 3                  |
 * | `label`         | Path patterns separated by commas                                                                                                                                                                                                                                                       | No label           |
 * | `color`         | `pattern=rrggbb` pairs separated by commas, such as `hero/arm=ff8800,curve/section=00ff00`                                                                                                                                                                                              | No colour          |
 * | `trail`         | Path patterns of the objects whose travel is drawn, separated by commas                                                                                                                                                                                                                 | No trail           |
 * | `reach`         | Seconds a trail samples before and after the drawn second, positive                                                                                                                                                                                                                     | 1                  |
 * | `ticks`         | Trail samples per second, positive                                                                                                                                                                                                                                                      | 5                  |
 * | `grid`          | `x0,z0,x1,z1`, a floor rectangle in metres, with optional `@step=` a positive spacing (1) and `@y=` the floor height (0); at most 1,000 steps along each axis                                                                                                                           | No grid            |
 * | `underlay`      | `name:x0,z0,x1,z1`, a supplied reference image from its top-left to its bottom-right floor corner, or `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`, two image pixels from its top-left corner with the floor points they show; either with optional `@y=` (0) and `@opacity=` in (0, 1] (0.5) | No underlay        |
 * | `pick`          | `u:v` points separated by commas, fractions of the picture from its top-left corner in [0, 1]                                                                                                                                                                                           | No point           |
 *
 * A switch is on for the empty string, `1` or `true` and off for `0` or
 * `false`. Any other text, an unknown shade or a number out of range throws
 * an `Error` that names the key, the text and what is accepted. Mark kinds
 * are not checked here, because their producers own them; `applyInspection`
 * refuses a kind pattern that matches no kind it is given.
 *
 * ```ts
 * const request = parseInspectionRequest((key) =>
 *   url.searchParams.get(key),
 * );
 * ```
 */
export function parseInspectionRequest(
  read: (key: string) => string | null | undefined,
): IAutoMovieInspectionRequest {
  const shade: string = read("shade") ?? "beauty";
  if (!isShade(shade))
    throw new Error(
      `Inspection shade "${shade}" is not one of ${Object.keys(SHADES).join(", ")}`,
    );
  return {
    parts: list(read("parts")),
    hide: list(read("hide")),
    shade,
    surface: flag("surface", read("surface"), true),
    marks: list(read("marks")),
    sliver: positive("sliver", read("sliver")),
    section: parseInspectionRequestSection(read("section")),
    xray: flag("xray", read("xray"), false),
    stroke: positive("stroke", read("stroke")) ?? STROKE,
    label: list(read("label")),
    color: colors(read("color")),
    trail: list(read("trail")),
    reach: positive("reach", read("reach")) ?? REACH,
    ticks: positive("ticks", read("ticks")) ?? TICKS,
    grid: parseInspectionRequestGrid(read("grid")),
    underlay: parseInspectionRequestUnderlay(read("underlay")),
    pick: picks(read("pick")),
  };
}

/**
 * Most grid steps along one axis: 1 km at 1 m or 100 m at 0.1 m, which keeps a
 * mistyped rectangle or step from building millions of lines.
 */
const MAXIMUM_GRID_STEPS: number = 1_000;

/**
 * Opacity of an underlay when none is asked: half, so the floor and the marks
 * on it stay readable through the reference.
 */
const UNDERLAY_OPACITY: number = 0.5;

/**
 * Stroke width in output pixels when none is asked: three, which stays visible
 * when a still is reduced into a contact-sheet cell.
 */
const STROKE: number = 3;

/**
 * Seconds a trail reaches before and after the drawn second when none is asked:
 * one, which shows where a movement comes from and goes within a typical
 * action.
 */
const REACH: number = 1;

/**
 * Trail samples per second when none is asked: five, the lower end of the five
 * to ten stills per second the capture skill reads a movement at.
 */
const TICKS: number = 5;

/**
 * Every shade, keyed so the compiler refuses a list that misses one.
 */
const SHADES: Record<AutoMovieInspectionShade, true> = {
  beauty: true,
  depth: true,
  mask: true,
  normal: true,
  outline: true,
  pose: true,
  albedo: true,
  graphics: true,
  clay: true,
  faces: true,
};

/**
 * The shade names, for membership checks.
 */
const SHADE_NAMES: ReadonlySet<string> = new Set(Object.keys(SHADES));

/**
 * Whether a text names a shade, narrowing it to the shade it names.
 */
function isShade(text: string): text is AutoMovieInspectionShade {
  return SHADE_NAMES.has(text);
}

/**
 * The non-empty items of a comma-separated text.
 */
function list(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(",")
    .map((item: string): string => item.trim())
    .filter((item: string): boolean => item !== "");
}

/**
 * The `pattern=rrggbb` pairs of a comma-separated text.
 */
function colors(
  text: string | null | undefined,
): IAutoMovieInspectionColorAssignment[] {
  return list(text).map((item: string): IAutoMovieInspectionColorAssignment => {
    const pair: RegExpExecArray | null = /^(.+)=([0-9a-fA-F]{6})$/u.exec(item);
    if (pair === null)
      throw new Error(`Inspection color "${item}" is not pattern=rrggbb`);
    return { pattern: pair[1]!.trim(), color: Number.parseInt(pair[2]!, 16) };
  });
}

/**
 * A switch: on for the empty string, `1` or `true`, off for `0` or `false`.
 */
function flag(
  key: string,
  text: string | null | undefined,
  absent: boolean,
): boolean {
  if (text === null || text === undefined) return absent;
  if (text === "" || text === "1" || text === "true") return true;
  if (text === "0" || text === "false") return false;
  throw new Error(`Inspection ${key} "${text}" is not 1, true, 0 or false`);
}

/**
 * A positive finite number, or null when the key is absent.
 */
function positive(key: string, text: string | null | undefined): number | null {
  if (text === null || text === undefined) return null;
  const value: number | null = readInspectionNumber(text);
  if (value === null || value <= 0)
    throw new Error(`Inspection ${key} "${text}" is not a positive number`);
  return value;
}

/**
 * The floor rectangle `x0,z0,x1,z1` and its `@key=value` options, or null when
 * the text is not that form or names an option outside `keys`.
 */
function parseInspectionRequestFloor(text: string, keys: readonly string[]): IFloorText | null {
  const [head, ...rest]: string[] = text.split("@");
  const corners: (number | null)[] = head!
    .split(",")
    .map((item: string): number | null => readInspectionNumber(item));
  if (
    corners.length !== 4 ||
    corners.some((value: number | null): boolean => value === null)
  )
    return null;
  const [x0, z0, x1, z1]: number[] = corners as number[];
  const options: Map<string, number> = new Map<string, number>();
  for (const item of rest) {
    const pair: RegExpExecArray | null = /^\s*([a-z]+)\s*=(.*)$/u.exec(item);
    const value: number | null =
      pair === null ? null : readInspectionNumber(pair[2]!);
    if (
      pair === null ||
      value === null ||
      !keys.includes(pair[1]!) ||
      options.has(pair[1]!)
    )
      return null;
    options.set(pair[1]!, value);
  }
  return { min: { x: x0!, z: z0! }, max: { x: x1!, z: z1! }, options };
}

/**
 * The grid a text spells: `x0,z0,x1,z1` with optional `@step=` and `@y=`.
 */
function parseInspectionRequestGrid(
  text: string | null | undefined,
): IAutoMovieInspectionGrid | null {
  if (text === null || text === undefined) return null;
  const read: IFloorText | null = parseInspectionRequestFloor(text, [
    "step",
    "y",
  ]);
  const step: number = read?.options.get("step") ?? 1;
  if (
    read === null ||
    read.min.x >= read.max.x ||
    read.min.z >= read.max.z ||
    step <= 0 ||
    (read.max.x - read.min.x) / step > MAXIMUM_GRID_STEPS ||
    (read.max.z - read.min.z) / step > MAXIMUM_GRID_STEPS
  )
    throw new Error(
      `Inspection grid "${text}" is not x0,z0,x1,z1 in metres with x0 < x1 and z0 < z1, optional @step= a positive spacing of at most ${MAXIMUM_GRID_STEPS} steps along each axis and @y= the floor height`,
    );
  return {
    min: read.min,
    max: read.max,
    y: read.options.get("y") ?? 0,
    step,
  };
}

/**
 * The underlay a text spells, in either form: `name:x0,z0,x1,z1` or
 * `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`, each with optional `@y=` and
 * `@opacity=`. A colon before the first `@` names the corner form.
 */
function parseInspectionRequestUnderlay(
  text: string | null | undefined,
): IAutoMovieInspectionUnderlay | null {
  if (text === null || text === undefined) return null;
  const colon: number = text.indexOf(":");
  const at: number = text.indexOf("@");
  return colon >= 0 && (at < 0 || colon < at)
    ? cornerUnderlay(text, colon)
    : pinUnderlay(text);
}

/**
 * The corner form `name:x0,z0,x1,z1` with optional `@y=` and `@opacity=`.
 */
function cornerUnderlay(
  text: string,
  colon: number,
): IAutoMovieInspectionUnderlayCorners {
  const name: string = text.slice(0, colon).trim();
  const read: IFloorText | null = parseInspectionRequestFloor(
    text.slice(colon + 1),
    ["y", "opacity"],
  );
  const opacity: number = read?.options.get("opacity") ?? UNDERLAY_OPACITY;
  if (
    name === "" ||
    read === null ||
    read.min.x >= read.max.x ||
    read.min.z >= read.max.z ||
    opacity <= 0 ||
    opacity > 1
  )
    throw new Error(
      `Inspection underlay "${text}" is neither name:x0,z0,x1,z1 in metres with x0 < x1 and z0 < z1 nor name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1, each with optional @y= the floor height and @opacity= in (0, 1]`,
    );
  return {
    kind: "corners",
    name,
    min: read.min,
    max: read.max,
    y: read.options.get("y") ?? 0,
    opacity,
  };
}

/**
 * The pin form `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1` with optional `@y=` and
 * `@opacity=`: exactly two pins, each an image pixel and the floor point it
 * shows, differing in both image and floor.
 */
function pinUnderlay(text: string): IAutoMovieInspectionUnderlayPins {
  function refuse(): never {
    throw new Error(
      `Inspection underlay "${text}" is neither name:x0,z0,x1,z1 nor name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1, two image pixels from the top-left corner with the floor points in metres they show, differing in both image and floor, each with optional @y= the floor height and @opacity= in (0, 1]`,
    );
  }
  const [head, ...items]: string[] = text.split("@");
  const name: string = head!.trim();
  const pins: IAutoMovieInspectionUnderlay.IPin[] = [];
  const options: Map<string, number> = new Map<string, number>();
  for (const item of items) {
    const pair: RegExpExecArray | null = /^\s*([a-z]+)\s*=(.*)$/u.exec(item);
    if (pair === null) return refuse();
    const key: string = pair[1]!;
    if (key === "pin") {
      const values: (number | null)[] = pair[2]!
        .split(",")
        .map((value: string): number | null => readInspectionNumber(value));
      if (
        values.length !== 4 ||
        values.some((value: number | null): boolean => value === null)
      )
        return refuse();
      const [u, v, x, z]: number[] = values as number[];
      pins.push({ pixel: { u: u!, v: v! }, floor: { x: x!, z: z! } });
      continue;
    }
    const value: number | null = readInspectionNumber(pair[2]!);
    if (
      (key !== "y" && key !== "opacity") ||
      value === null ||
      options.has(key)
    )
      return refuse();
    options.set(key, value);
  }
  const opacity: number = options.get("opacity") ?? UNDERLAY_OPACITY;
  if (name === "" || pins.length !== 2 || opacity <= 0 || opacity > 1)
    return refuse();
  const first: IAutoMovieInspectionUnderlay.IPin = pins[0]!;
  const second: IAutoMovieInspectionUnderlay.IPin = pins[1]!;
  if (
    (first.pixel.u === second.pixel.u && first.pixel.v === second.pixel.v) ||
    (first.floor.x === second.floor.x && first.floor.z === second.floor.z)
  )
    return refuse();
  return {
    kind: "pins",
    name,
    pins: [first, second],
    y: options.get("y") ?? 0,
    opacity,
  };
}

/**
 * The `u:v` points of a comma-separated text, each fraction in [0, 1].
 */
function picks(
  text: string | null | undefined,
): IAutoMovieInspectionPickPoint[] {
  return list(text).map((item: string): IAutoMovieInspectionPickPoint => {
    const halves: string[] = item.split(":");
    const u: number | null =
      halves.length === 2 ? readInspectionNumber(halves[0]!) : null;
    const v: number | null =
      halves.length === 2 ? readInspectionNumber(halves[1]!) : null;
    if (u === null || v === null || u < 0 || u > 1 || v < 0 || v > 1)
      throw new Error(
        `Inspection pick "${item}" is not u:v with both fractions of the picture in [0, 1]`,
      );
    return { u, v };
  });
}

/**
 * A floor rectangle as written, with its options.
 */
interface IFloorText {
  /**
   * Corner with the first-written coordinates.
   */
  min: IAutoMovieInspectionGrid.IFloorPoint;

  /**
   * Corner with the last-written coordinates.
   */
  max: IAutoMovieInspectionGrid.IFloorPoint;

  /**
   * The `@key=value` options by key.
   */
  options: Map<string, number>;
}

/**
 * The cut a text spells, in either of its two forms.
 */
function parseInspectionRequestSection(
  text: string | null | undefined,
): IAutoMovieSectionPlane | null {
  if (text === null || text === undefined) return null;
  function refuse(): never {
    throw new Error(
      `Inspection section "${text}" is neither an axis cut such as y:1.2 or -x:0 nor px,py,pz:nx,ny,nz with a direction that is not zero`,
    );
  }
  const halves: string[] = text.split(":");
  if (halves.length !== 2) return refuse();

  // Axis form: the sign names the side that is cut away.
  const axis: RegExpExecArray | null = /^([+-]?)([xyz])$/.exec(
    halves[0]!.trim(),
  );
  if (axis !== null) {
    const offset: number | null = readInspectionNumber(halves[1]!);
    if (offset === null) return refuse();
    const sign: number = axis[1] === "-" ? -1 : 1;
    return {
      point: {
        x: axis[2] === "x" ? offset : 0,
        y: axis[2] === "y" ? offset : 0,
        z: axis[2] === "z" ? offset : 0,
      },
      normal: {
        x: axis[2] === "x" ? sign : 0,
        y: axis[2] === "y" ? sign : 0,
        z: axis[2] === "z" ? sign : 0,
      },
    };
  }

  // General form: a point and the direction cut away.
  const point: IAutoMovieVector3 | null = readInspectionVector(halves[0]!);
  const normal: IAutoMovieVector3 | null = readInspectionVector(halves[1]!);
  if (
    point === null ||
    normal === null ||
    (normal.x === 0 && normal.y === 0 && normal.z === 0)
  )
    return refuse();
  return { point, normal };
}
