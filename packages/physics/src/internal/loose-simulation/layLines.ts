import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseVolume } from "./ILooseVolume";
import type { IMeshChange } from "./IMeshChange";
import type { IMeshDivision } from "./IMeshDivision";
import { crossCord } from "./crossCord";
import { crossSheet } from "./crossSheet";
import { faceInto } from "./faceInto";
import { namesPart } from "./namesPart";
import { placeCuts } from "./placeCuts";
import { startDivision } from "./startDivision";
import { sweepStrip } from "./sweepStrip";

/**
 * Lay the known lines of cuts into the meshes, before anything opens.
 *
 * So a cut is where it was stated, and nothing is weaker before its second. A line that states no way goes
 * through the whole thickness of a cord or a sheet. A volume has no thickness of its own, so the line goes into it
 * square to the nearest surface and through all of it, which is told.
 *
 * A line that goes past its part cuts nothing, which is told.
 *
 * @returns For each matter its change, or `null` when no line is left to lay.
 */
export function layLines(
  { matters, props: { changes }, report }: Pick<ILooseCase, "matters" | "props" | "report">,
): readonly (IMeshChange | null)[] | null {
  const laid: readonly (IMeshChange | null)[] = matters.map((matter) => {
    const { part, declared, mesh, rest } = matter;
    const due: readonly AutoMoviePhysicsLooseSimulation.ICut[] = changes.filter(
      (change): change is AutoMoviePhysicsLooseSimulation.ICut =>
        change.type === "cut" &&
        !mesh.laid.includes(change.statement) &&
        namesPart([change.part], part),
    );
    if (due.length === 0) return null;
    const division: IMeshDivision = startDivision(mesh, rest);
    function miss(statement: number): void {
      report.tell("missed", statement, "a line that goes through the part", `The line of cut ${statement} does not go through loose part "${declared.id}" of body ${part.body}. Nothing is cut there.`, "State the line on the rest shape of the part.", [statement]);
    }

    // These name the cells of the mesh as it was, so they come before anything else is divided.
    const crossings: ILooseCut[] = [];
    for (const cut of due) {
      if (cut.into || declared.type === "volume") continue;
      const own: readonly ILooseCut[] =
        declared.type === "cord"
          ? crossCord(mesh, rest, declared.radius, cut)
          : crossSheet(mesh, rest, cut);
      if (own.length === 0) miss(cut.statement);
      crossings.push(...own);
    }
    placeCuts(division, crossings, []);
    let swept: number = 0;
    for (const { statement, path, seconds, into } of due) {
      const led = into
        ? { path, into }
        : isVolume(matter)
          ? faceInto(matter, { path })
          : null;
      if (!led) continue;
      if (!into)
        report.tell("missing", statement, "the way into the matter", `Cut ${statement} states no way along which its line is led through volume "${declared.id}" of body ${part.body}. It is led square to the nearest surface, along ${led.into.x}, ${led.into.y}, ${led.into.z} metres, through all of it.`, "State the way beside the line.");
      const sides: number = sweepStrip(division, { statement, seconds, ...led });
      if (sides === 0) miss(statement);
      swept += sides;
    }
    if (crossings.length + swept === 0) return null;
    const divided: IMeshChange = division.finish();
    return {
      ...divided,
      mesh: {
        ...divided.mesh,
        laid: [...mesh.laid, ...due.map(({ statement }) => statement)],
      },
    };
  });
  return laid.some((change) => change !== null) ? laid : null;
}

function isVolume(matter: ILooseMatter): matter is ILooseVolume {
  return "volume" in matter;
}
