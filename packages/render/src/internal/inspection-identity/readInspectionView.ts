import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieInspectionFocus,
  IAutoMovieInspectionView,
  IAutoMovieInspectionViewError,
  IAutoMovieInspectionViewFixed,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { INSPECTION_VIEW_FORMS } from "./INSPECTION_VIEW_FORMS";
import { readInspectionNumber } from "./readInspectionNumber";
import { readInspectionVector } from "./readInspectionVector";
import { switchKey } from "./switchKey";
import { unescapeInspectionText } from "./unescapeInspectionText";

/**
 * Read one inspection view from its text, the form a page address, a command
 * line and a capture plan all write, or the reason the text is not one.
 *
 * | Text                         | View                                                                                                                |
 * | ---------------------------- | ------------------------------------------------------------------------------------------------------------------- |
 * | `film`                       | The subject's own delivery camera, unchanged                                                                        |
 * | `x,y,z:tx,ty,tz`             | A fixed camera at the first point looking at the second, in world metres, with the subject's lens and world `+Y` up |
 * | `x,y,z:tx,ty,tz@ortho=<m>`   | The same fixed camera, orthographic, `<m>` metres of world per picture pixel                                        |
 * | `x,y,z:tx,ty,tz@up=ux,uy,uz` | The same fixed camera with that up direction, such as a camera looking straight down                                |
 * | `x,y,z:tx,ty,tz@clip=<n>,<f>` | The same fixed camera drawing only from `<n>` to `<f>` metres ahead                                                |
 * | `<name>`                     | A subject's own view of that name, or a named viewpoint such as `front` fitted to what is drawn                     |
 * | `scene/<name>`               | The subject's own view alone, such as one named `film`                                                              |
 * | `viewpoint/<name>`           | The named viewpoint alone, also when the subject has a view of its name                                             |
 * | `az<a>-el<e>`                | The viewpoint at azimuth `<a>` from `+Z` toward `+X` and elevation `<e>`, degrees; `-roll<r>` turns the camera          |
 * | `<name>@ortho`               | The same fit with an orthographic camera                                                                            |
 * | `<name>@follow`              | The same fit made at each drawn second alone instead of over every second a capture plans                           |
 * | `<name>@focus=<pattern>`     | The same fit framing only the drawn objects and marks the path pattern selects                                      |
 * | `<name>@flagged`             | The same fit framing only the drawn flagged marks                                                                   |
 *
 * Switches may be combined in any order, such as
 * `three-quarter@ortho@focus=hero/torso` or
 * `0,1,4:0,1,0@ortho=0.004@up=0,0,-1`. A name writes `@`, `:`, `;`, `,` and
 * space as percent codes. Whether a name exists is decided by `AutoMovieRenderInspectionCamera.resolveView`,
 * which knows the subject.
 *
 * The error names the text and lists the accepted forms for empty
 * text, coordinates that are not two finite triples or that coincide, a switch
 * on `film`, a switch a form does not take (a fit's switches on a fixed camera,
 * `@up` or a valued `@ortho` on a name, a bare `@ortho` on a fixed camera), an
 * unknown or repeated switch, a scale that is not a positive number, an up
 * direction that is not a finite non-zero triple or lies along the line of
 * sight, clips that are not two ordered positive depths, an empty focus
 * pattern, and a focus pattern beside `@flagged`.
 */
export function readInspectionView(
  text: string,
): IAutoMovieResult<IAutoMovieInspectionView, IAutoMovieInspectionViewError, null> {
  function refuse(
    problem: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieInspectionViewError> {
    return {
      success: false,
      value: null,
      errors: [{
        domain: "inspection",
        kind: "view-request",
        severity: "error",
        path: "$input",
        value: text,
        expected: INSPECTION_VIEW_FORMS,
        reason: `Inspection view "${text}" ${problem}; a view is ${INSPECTION_VIEW_FORMS}`,
        fix: "Use a permitted view and its switches.",
      }],
    };
  }
  function accept(
    value: IAutoMovieInspectionView,
  ): IAutoMovieResult.ISuccess<
    IAutoMovieInspectionView,
    IAutoMovieInspectionViewError
  > {
    return { success: true, value };
  }
  if (text.trim() === "") return refuse("is empty");
  if (text === "film") return accept({ type: "film" });
  const [head, ...switches]: string[] = text.split("@");
  const seen: Set<string> = new Set<string>();

  // Fixed: two triples, then the scale and the up direction a recorded camera may need.
  if (head!.includes(":")) {
    const halves: string[] = head!.split(":");
    const position: IAutoMovieVector3 | null =
      halves.length === 2 ? readInspectionVector(halves[0]!) : null;
    const target: IAutoMovieVector3 | null =
      halves.length === 2 ? readInspectionVector(halves[1]!) : null;
    if (position === null || target === null)
      return refuse("is not two triples");
    const sight: IAutoMovieVector3 = {
      x: target.x - position.x,
      y: target.y - position.y,
      z: target.z - position.z,
    };
    if (sight.x === 0 && sight.y === 0 && sight.z === 0)
      return refuse("looks from its own target");
    let metresPerPixel: number | null = null;
    let up: IAutoMovieVector3 | null = null;
    let clip: IAutoMovieInspectionViewFixed["clip"];
    for (const written of switches) {
      const key: string = switchKey(written);
      if (seen.has(key)) return refuse(`repeats the switch @${key}`);
      seen.add(key);
      const value: string = written.slice(key.length + 1);
      if (key === "ortho") {
        if (!written.startsWith("ortho="))
          return refuse(
            "is a fixed camera, whose @ortho states its metres per pixel as @ortho=<m>",
          );
        const scale: number | null = readInspectionNumber(value);
        if (scale === null || scale <= 0)
          return refuse(
            `has @ortho=${value}, which is not a positive number of metres per pixel`,
          );
        metresPerPixel = scale;
      } else if (key === "up" && written.startsWith("up=")) {
        const direction: IAutoMovieVector3 | null = readInspectionVector(value);
        if (direction === null)
          return refuse(`has @up=${value}, which is not a triple`);
        up = direction;
        const cross: number = AutoMovieGeometryMath.hypot(
          up.y * sight.z - up.z * sight.y,
          up.z * sight.x - up.x * sight.z,
          up.x * sight.y - up.y * sight.x,
        );
        if (
          cross <=
          ALONG *
            AutoMovieGeometryMath.hypot(up.x, up.y, up.z) *
            AutoMovieGeometryMath.hypot(sight.x, sight.y, sight.z)
        )
          return refuse(
            `has @up=${value}, which is zero or lies along the line of sight`,
          );
      } else if (key === "clip" && written.startsWith("clip=")) {
        const depths: (number | null)[] = value
          .split(",")
          .map((depth: string): number | null => readInspectionNumber(depth));
        const [near, far]: (number | null)[] = depths;
        if (
          depths.length !== 2 ||
          near === null ||
          near === undefined ||
          far === null ||
          far === undefined ||
          near <= 0 ||
          far <= near
        )
          return refuse(
            `has @clip=${value}, which is not two positive depths in metres, the nearer first`,
          );
        clip = { near, far };
      } else return refuse(`is a fixed camera, which takes no @${written}`);
    }
    return accept({
      type: "fixed",
      ...{ position, target, metresPerPixel, up },
      ...(clip === undefined ? {} : { clip }),
    });
  }

  // Named: a name, then the switches of a fit.
  if (!/^[^@:;,\s]+$/u.test(head!)) return refuse("does not start with a name");
  if (head === "film")
    return refuse("is the film camera, which takes no switch");
  const source: RegExpExecArray | null = /^(scene|viewpoint)\/(.+)$/su.exec(
    head!,
  );
  let name: string;
  try {
    name = unescapeInspectionText(source === null ? head! : source[2]!);
  } catch (error) {
    return refuse(
      `has a name that cannot be read (${error instanceof Error ? error.message : String(error)})`,
    );
  }
  let orthographic: boolean = false;
  let follow: boolean = false;
  let focus: IAutoMovieInspectionFocus | null = null;
  for (const written of switches) {
    const key: string = switchKey(written);
    if (seen.has(key)) return refuse(`repeats the switch @${key}`);
    seen.add(key);
    if (
      (key === "focus" && seen.has("flagged")) ||
      (key === "flagged" && seen.has("focus"))
    )
      return refuse(`contradicts its focus with @${written}`);
    if (written === "ortho") orthographic = true;
    else if (written === "follow") follow = true;
    else if (written === "flagged") focus = { type: "flagged" };
    else if (written.startsWith("focus=")) {
      const pattern: string = written.slice("focus=".length);
      if (pattern === "") return refuse("has an empty focus pattern");
      try {
        unescapeInspectionText(pattern);
      } catch (error) {
        return refuse(
          `has a focus that cannot be read (${error instanceof Error ? error.message : String(error)})`,
        );
      }
      focus = { type: "pattern", pattern };
    } else
      return refuse(
        `has the switch @${written}, which a named view does not take`,
      );
  }
  // The bare name `film` is the film camera, so its written form states the source.
  const from: "scene" | "viewpoint" | undefined =
    source === null || (source[1] === "scene" && name === "film")
      ? undefined
      : (source[1] as "scene" | "viewpoint");
  return accept({
    type: "named",
    name,
    ...(from === undefined ? {} : { from }),
    ...{ orthographic, follow, focus },
  });
}

/**
 * Sine below which an up direction lies along the line of sight. The components that
 * are read round by less, so that a smaller one gives the camera a chance roll.
 */
const ALONG: number = 1e-12;
