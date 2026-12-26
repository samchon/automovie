import type {
  IAutoMovieMark,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";

/** Read the world positions already placed by the player, only for requested overlays. */
export function marks(
  motion: IAutoMovieStagedMotion,
  sample: IAutoMovieStagedSample,
  joints: boolean,
  bones: boolean,
  impacts: boolean,
): IAutoMovieMark[] {
  const output: IAutoMovieMark[] = [];
  if (joints || bones)
    sample.bodies.forEach((body, index) => {
      if (body.type !== "present") return;
      const { frames } = body;
      const { id, rig } = motion.bodies[index]!;
      const dots: number[] = [];
      const segments: number[] = [];
      function append(points: number[], frame: number): void {
        const offset = 7 * frame;
        points.push(frames[offset]!, frames[offset + 1]!, frames[offset + 2]!);
      }
      rig.links.forEach(({ parent }, link) => {
        if (parent < 0) return;
        if (joints) append(dots, link);
        if (bones) {
          append(segments, parent);
          append(segments, link);
        }
      });
      if (dots.length)
        output.push({
          kind: "joint", path: id + "/joint", label: id,
          shape: { type: "points", points: dots },
          flagged: false, anchor: null, color: 0xb0690c,
        });
      if (segments.length)
        output.push({
          kind: "bone", path: id + "/bone", label: id,
          shape: { type: "segments", points: segments },
          flagged: false, anchor: null, color: 0x3b7cb9,
        });
    });
  if (impacts)
    for (const event of motion.events) {
      if (event.second !== sample.second || event.point === null) continue;
      const { x, y, z } = event.point;
      const path = event.statement.path.join("/");
      output.push({
        kind: "contact", path, label: path,
        shape: { type: "points", points: [x, y, z] },
        flagged: false, anchor: null, color: 0xb0690c,
      });
    }
  return output;
}
