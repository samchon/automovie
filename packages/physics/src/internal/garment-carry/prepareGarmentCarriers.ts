import {
  AutoMovieGeometryMeshFollow,
  AutoMovieGeometryResultOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieGeometryError,
} from "@automovie/interface";

/**
 * Prepare the faces of the skin that a cloth states for its particles.
 *
 * Unknown references are told and the others still count. A group that is left without a face is told as well, and never
 * opens the rest of the skin to its particles.
 *
 * @param sheet Retained faces of the skin.
 * @param neutral Skin in its neutral pose.
 * @param count Number of particles of the cloth.
 * @param triangles Number of triangles of the skin as it was stated, with those that were not retained.
 * @param groups Particles with the original numbers of the faces that may carry them.
 */
export function prepareGarmentCarriers(
  sheet: AutoMovieGeometryMeshFollow.ISheet,
  neutral: ArrayLike<number>,
  count: number,
  triangles: number,
  groups: NonNullable<IAutoMovieGarmentSolver.ICarried["carriers"]>,
): {
  readonly errors: readonly IAutoMovieGeometryError[];

  /** Whether a stated particle has no face in any of its groups. */
  readonly lost: boolean;

  /**
   * The retained face nearest to a place on the middle surface, among those of all particles that meet there. It is
   * `undefined` if one of them may be carried by any face.
   */
  readonly choose: (particles: ArrayLike<number>, x: number, y: number, z: number) => number | undefined;
} {
  const errors: IAutoMovieGeometryError[] = [];
  const retained: ReadonlyMap<number, number> = new Map(Array.from(sheet.ordinals, (ordinal, face) => [ordinal, face]));
  /** For each stated particle the faces of its groups. */
  const own: Map<number, (() => IPatch)[]> = new Map();
  for (const [index, { particles, faces }] of groups.entries()) {
    const path: string = `cloth.carriers[${index}]`;
    tell(`${path}.particles`, "particles", particles.filter((particle) => !isIndex(particle, count)), count);
    const usable: readonly number[] = [...new Set(faces)]
      .flatMap((ordinal) => retained.get(ordinal) ?? [])
      .filter(hasArea)
      .sort((a, b) => a - b);
    if (usable.length > 0)
      tell(`${path}.faces`, "faces of the skin", faces.filter((face) => !isIndex(face, triangles)), triangles);
    else
      errors.push(...AutoMovieGeometryResultOperations.refuseGeometry(
        "mesh",
        `Group ${index} of the carried particles names no face of the skin that can carry them.`,
        {
          path: `${path}.faces`,
          value: faces,
          expected: `at least one of the ${triangles} faces of the skin with an area`,
          fix: "Name the faces of the part that carries these particles, or leave the group out.",
        },
      ).errors);
    // Each group is boxed once, when the first place asks for it.
    let patch: IPatch | undefined;
    const read = (): IPatch => {
      patch ??= layPatch(usable);
      return patch;
    };
    for (const particle of new Set(particles)) {
      if (!isIndex(particle, count)) continue;
      const patches = own.get(particle) ?? [];
      own.set(particle, patches);
      if (usable.length > 0) patches.push(read);
    }
  }
  return { errors, lost: [...own.values()].some((patches) => patches.length === 0), choose };

  function choose(particles: ArrayLike<number>, x: number, y: number, z: number): number | undefined {
    const near: Set<() => IPatch> = new Set();
    for (let i: number = 0; i < particles.length; ++i) {
      const patches = own.get(particles[i]!);
      if (!patches?.length) return undefined;
      for (const patch of patches) near.add(patch);
    }
    let best: number | undefined;
    let least: number = Infinity;
    for (const patch of near) {
      const { faces, surface, root } = patch();
      const found = AutoMovieGeometryMeshFollow.find(root, surface.indices, neutral, [x, y, z])!;
      const face: number = faces[found.face]!;
      if (found.distance < least || (found.distance === least && face < best!)) [best, least] = [face, found.distance];
    }
    return best;
  }

  function tell(path: string, name: string, unknown: readonly number[], limit: number): void {
    if (unknown.length === 0) return;
    errors.push(...AutoMovieGeometryResultOperations.refuseGeometry(
      "mesh",
      `The carried particles name ${name} that do not exist: ${unknown.join(", ")}.`,
      { path, value: unknown, expected: `whole numbers from 0 to ${limit - 1}` },
    ).errors);
  }

  /** Nothing can be bound to a face that has no axes. */
  function hasArea(face: number): boolean {
    const [a, b, c] = [sheet.indices[3 * face]!, sheet.indices[3 * face + 1]!, sheet.indices[3 * face + 2]!];
    return AutoMovieGeometryMeshFollow.frame(neutral, [a, b, c]) !== null;
  }

  function layPatch(faces: readonly number[]): IPatch {
    const surface: AutoMovieGeometryMeshFollow.ISheet = AutoMovieGeometryMeshFollow.prepareSheet(
      faces.flatMap((face) => [0, 1, 2].map((corner) => sheet.indices[3 * face + corner]!)),
      neutral.length / 3,
    );
    return { faces, surface, root: AutoMovieGeometryMeshFollow.box(surface, neutral) };
  }
}

/** Some faces of the skin by themselves. */
interface IPatch {
  /** Their retained numbers, in rising order. */
  readonly faces: readonly number[];
  readonly surface: AutoMovieGeometryMeshFollow.ISheet;
  readonly root: ReturnType<typeof AutoMovieGeometryMeshFollow.box>;
}

function isIndex(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count;
}
