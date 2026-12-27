import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { addDiagonal } from "./addDiagonal";
import { addGripBlocks } from "./addGripBlocks";
import { addMoves } from "./addMoves";
import { gripEnd } from "./gripEnd";
import { loadEnd } from "./loadEnd";
import { readGrips } from "./readGrips";
import { readStrand } from "./readStrand";
import { stiffenArm } from "./stiffenArm";
import { yieldStrand } from "./yieldStrand";

/**
 * Write the pull of a hold that keeps a way through several places from becoming longer than its length.
 *
 * The pull is one number along the whole way, so each place between both ends lets it slide through without
 * friction. A firm way stops the motion along it without storing elastic energy.
 *
 * A taut way also resists a movement across itself, by its pull over the length of each straight part.
 *
 * @param states Thirteen numbers for each rigid body at the present places.
 * @param from The state at the begin of the step.
 * @param pulls The pulls of the pieces, then six numbers for each hold.
 * @param hold Number of the hold.
 * @returns What the places receive that are no points, and by how much a rigid body gave.
 */
export function writeStrand(
  one: ILooseCase,
  system: ILooseSystem,
  { over, ...own }: ILooseHold & { readonly over: readonly ILooseEnd[] },
  places: Float64Array,
  states: Float64Array,
  from: Pick<ILooseState, "give" | "places" | "rigids">,
  pulls: Float64Array,
  hold: number,
  begin: number,
  second: number,
): { readonly loads: readonly ILooseLoad[]; readonly depth: number } {
  const node: number = system.holds[hold];
  const pull: number = pulls[one.lengths.length + HELD * hold];
  const read = readStrand(one, { ...own, over }, places, states, second);
  const { stops, legs } = read;
  const { miss, give } = yieldStrand(
    one,
    { ...own, over },
    read,
    from.give,
    from,
    begin,
    second,
  );
  if (miss <= 0 && (own.yields || pull <= 0)) {
    system.right[system.elimination.starts[node]] -= pull;
    addDiagonal(system, node, 0);
    return { loads: [], depth: 0 };
  }
  const grips: readonly (readonly ILooseGrip[])[] = stops.map(
    ({ end, known, place }) => gripEnd(one, system, end, 1, place, places, states, second, known).grips,
  );
  addMoves(
    system,
    stops.flatMap(({ way }, stop) => readGrips(grips[stop], [...way, 0, 0, 0])),
    pull,
    0,
    { node, row: 0, miss, give: own.yields ? give : 0 },
  );
  if (pull > 0) {
    for (const [leg, { along, long }] of legs.entries()) {
      if (long === 0) continue;
      // What only turns a place has no share in its way here.
      const both: readonly ILooseGrip[] = [...grips[leg + 1], ...grips[leg].map((
        grip,
      ) => ({ ...grip, share: -grip.share }))].filter(
        ({ share }) => share !== 0,
      );
      addGripBlocks(
        system,
        both,
        both,
        Array.from(
          { length: 9 },
          (_, k) => (pull / long) * ((k % 4 === 0 ? 1 : 0) - along[Math.floor(k / 3)] * along[k % 3]),
        ),
      );
    }
    for (const [stop, { way }] of stops.entries())
      for (const { node: other, share, arm } of grips[stop])
        if (arm)
        stiffenArm(system, other, arm, way.map((
        value,
      ) => -share * pull * value));
  }
  return {
    depth: own.yields ? 0 : Math.abs(miss),
    loads: stops.flatMap(({ end, known, place, way: [x, y, z] }) =>
      loadEnd(
        one,
        end,
        {
          statement: own.statement,
          point: place,
          force: [-pull * x, -pull * y, -pull * z],
          moment: [0, 0, 0],
        },
        places,
        states,
        second,
        known,
      ),
    ),
  };
}
