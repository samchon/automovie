import assert from "node:assert/strict";

import { markSites } from "./markSites.ts";

/** Tag actual work in the counted walk bundle. A reused pose or pair never enters its search. */
export function markWalk() {
  const engine = "packages/kinematics/src/internal/";
  const probes = new Map([
    [engine + "pose-solve/solvePose.ts", {
      sites: ["const searched: ISolvedSteps = reused === null"],
      before: `if (reused === null) {
        const ids = props.part.unknowns.map(({ body }) => props.staging.bodies[body].id);
        walkCount(props.rounds === 0 ? "poseCheck" : "poseSearch", ids);
      }`,
    }],
    [engine + "mass-movement/prepareReserveReader.ts", {
      sites: ["let asked = askAt(second, side);", "const asked = askAt(second, side);"],
      before: 'walkCount("reserveProbe", Array.from(bodies, body => staging.bodies[body].id));',
    }],
    [engine + "clearance-measuring/measureClearances.ts", {
      sites: ["known.push(pair);"],
      before: 'walkCount("pairProof", [staging.bodies[pair.a.body].id, staging.bodies[pair.b.body].id]);',
    }],
    ["packages/compiler/src/internal/records/inspectOpaque.ts", {
      sites: ["const keys: readonly (string | symbol)[] = Reflect.ownKeys(obj);"],
      before: `walkCount(walkSeen.has(obj) ? "opaqueRevisit" : "opaqueFirst", []);
        walkSeen.add(obj);`,
    }],
  ]);
  const seen = new Set<string>();
  function instrument(file: string, source: string): string {
    const probe = probes.get(file);
    if (!probe) return source;
    assert(!seen.has(file), "Duplicate walking probe in " + file);
    const code = markSites(source);
    assert(!code.has("walkCount") && !code.has("walkSeen"));
    const matches = probe.sites.filter(code.has);
    assert.equal(matches.length, 1, "Changed walking probe in " + file);
    const site = matches[0]!;
    code.replace(site, probe.before + "\n" + site, "Changed walking probe in " + file);
    seen.add(file);
    return code.finish() + `
      import * as walkChannel from "node:diagnostics_channel";
      const walkOwner = walkChannel.channel("automovie.benchmark.owner");
      const walkSeen = new WeakSet();
      function walkCount(name, participants) {
        const group = participants.length ? "." + participants.sort().join("+") : "";
        walkOwner.publish({ name: "walk." + name + group });
      }
    `;
  }
  return {
    instrument,
    finish() {
      assert.deepEqual([...probes.keys()].filter((file) => !seen.has(file)), [], "Missing walking probes");
      return { walk: [...probes.keys()] };
    },
  };
}
