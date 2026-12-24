import type { IClothNeighbours } from "./IClothNeighbours";
import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";
import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";
import type { RefitIndexedClothSweptTree } from "./RefitIndexedClothSweptTree";
import { prepareIndexedClothSweptTree } from "./prepareIndexedClothSweptTree";

/**
 * Keep the feature pairs of a cloth that are close enough to meet, and gather
 * them again only when a particle has left the room its last gathering gave it.
 *
 * A gathering enlarges each particle's swept box by the contact gap and by the
 * travel it covers in that pass, so the box also holds the corrections of the
 * step and a next step of the same length. While every particle stays in its
 * enlarged box, two features whose boxes meet are on the gathered list, so a
 * pass tests only that list against the exact boxes. The enlarged boxes that
 * hold until their content leaves them follow Bullet d3afe761, btDbvt::update
 * (zlib). A feature that leaves its room within a pass searches the tree of
 * that pass instead. Both ways visit the same pairs in the same order.
 */
export function prepareClothNeighbours({
  count,
  triangles,
  edges,
  gap,
}: {
  count: number;
  triangles: readonly IndexedClothFeature[];
  edges: readonly IndexedClothFeature[];
  gap: number;
}): () => IClothNeighbours {
  const points: IndexedClothFeature[] = Array.from(
    { length: count },
    (_: unknown, index: number): IndexedClothFeature => [index],
  );
  const openFaces: () => RefitIndexedClothSweptTree =
    prepareIndexedClothSweptTree(triangles, gap);
  const openEdges: () => RefitIndexedClothSweptTree =
    prepareIndexedClothSweptTree(edges, gap);

  return (): IClothNeighbours => {
    const faceBank: IBank = openBank(points, triangles, openFaces(), false);
    const edgeBank: IBank = openBank(edges, edges, openEdges(), true);
    // The boxes hold their low corners as positions and their high corners
    // as predictions, so that the tree reads them as a moment.
    const start: IndexedClothMoment = openBoxes(count);
    const room: IndexedClothMoment = openBoxes(count);
    room.position.fill(Infinity);
    room.predicted.fill(-Infinity);
    let position: Float64Array<ArrayBufferLike> = start.position;
    let predicted: Float64Array<ArrayBufferLike> = start.predicted;
    let fitted: boolean = false;

    function begin(moment: IndexedClothMoment): void {
      position = moment.position;
      predicted = moment.predicted;
      fitted = false;
      const lows: Float64Array<ArrayBufferLike> = start.position;
      const highs: Float64Array<ArrayBufferLike> = start.predicted;
      let held: boolean = true;
      for (let at: number = 0; at < lows.length; ++at) {
        const from: number = position[at]!;
        const to: number = predicted[at]!;
        const low: number = from < to ? from : to;
        const high: number = from > to ? from : to;
        lows[at] = low;
        highs[at] = high;
        held &&= low >= room.position[at]! && high <= room.predicted[at]!;
      }
      if (!held) {
        for (let base: number = 0; base < lows.length; base += 3) {
          const slack: number = gap + Math.max(
            highs[base]! - lows[base]!,
            highs[base + 1]! - lows[base + 1]!,
            highs[base + 2]! - lows[base + 2]!,
          );
          for (let at: number = base; at < base + 3; ++at) {
            room.position[at] = lows[at]! - slack;
            room.predicted[at] = highs[at]! + slack;
          }
        }
        gather(faceBank);
        gather(edgeBank);
      }
      bound(faceBank);
      bound(edgeBank);
    }

    /** List each owner's features whose enlarged boxes meet its own. */
    function gather(bank: IBank): void {
      const search: IndexedClothSweptQuery = bank.refit(room);
      bank.slots.length = 0;
      for (let owner: number = 0; owner < bank.owners.length; ++owner) {
        const feature: IndexedClothFeature = bank.owners[owner]!;
        bank.offsets[owner] = bank.slots.length;
        search(feature, bank.later ? owner + 1 : 0, (slot: number): void => {
          if (!shares(feature, bank.features[slot]!)) bank.slots.push(slot);
        });
      }
      bank.offsets[bank.owners.length] = bank.slots.length;
    }

    /** Write the features' boxes at the pass start, enlarged by the gap above. */
    function bound({ features, bounds }: IBank): void {
      const lows: Float64Array<ArrayBufferLike> = start.position;
      const highs: Float64Array<ArrayBufferLike> = start.predicted;
      for (let slot: number = 0; slot < features.length; ++slot) {
        const feature: IndexedClothFeature = features[slot]!;
        for (let axis: number = 0; axis < 3; ++axis) {
          let low: number = Infinity;
          let high: number = -Infinity;
          for (let vertex: number = 0; vertex < feature.length; ++vertex) {
            const at: number = 3 * feature[vertex]! + axis;
            if (lows[at]! < low) low = lows[at]!;
            if (highs[at]! > high) high = highs[at]!;
          }
          bounds[6 * slot + axis] = low;
          bounds[6 * slot + 3 + axis] = high + gap;
        }
      }
    }

    function visitNear(
      bank: IBank,
      owner: number,
      visit: (slot: number) => void,
    ): void {
      const feature: IndexedClothFeature = bank.owners[owner]!;
      const { bounds, offsets, slots }: IBank = bank;
      const until: number = offsets[owner + 1]!;
      let held: boolean = true;
      let x: number = Infinity;
      let y: number = Infinity;
      let z: number = Infinity;
      let highX: number = -Infinity;
      let highY: number = -Infinity;
      let highZ: number = -Infinity;
      for (let vertex: number = 0; vertex < feature.length; ++vertex) {
        const at: number = 3 * feature[vertex]!;
        const ax: number = position[at]!;
        const bx: number = predicted[at]!;
        const lowX: number = ax < bx ? ax : bx;
        const topX: number = ax > bx ? ax : bx;
        const ay: number = position[at + 1]!;
        const by: number = predicted[at + 1]!;
        const lowY: number = ay < by ? ay : by;
        const topY: number = ay > by ? ay : by;
        const az: number = position[at + 2]!;
        const bz: number = predicted[at + 2]!;
        const lowZ: number = az < bz ? az : bz;
        const topZ: number = az > bz ? az : bz;
        held &&=
          lowX >= room.position[at]! && topX <= room.predicted[at]! &&
          lowY >= room.position[at + 1]! && topY <= room.predicted[at + 1]! &&
          lowZ >= room.position[at + 2]! && topZ <= room.predicted[at + 2]!;
        if (lowX < x) x = lowX;
        if (lowY < y) y = lowY;
        if (lowZ < z) z = lowZ;
        if (topX > highX) highX = topX;
        if (topY > highY) highY = topY;
        if (topZ > highZ) highZ = topZ;
      }
      if (!held) {
        search(bank, owner, visit);
        return;
      }
      highX += gap;
      highY += gap;
      highZ += gap;
      for (let at: number = offsets[owner]!; at < until; ++at) {
        const slot: number = slots[at]!;
        const base: number = 6 * slot;
        if (
          x <= bounds[base + 3]! && bounds[base]! <= highX &&
          y <= bounds[base + 4]! && bounds[base + 1]! <= highY &&
          z <= bounds[base + 5]! && bounds[base + 2]! <= highZ
        )
          visit(slot);
      }
    }

    /** Search the whole pass for a feature that has left its room. */
    function search(
      bank: IBank,
      owner: number,
      visit: (slot: number) => void,
    ): void {
      const feature: IndexedClothFeature = bank.owners[owner]!;
      if (!fitted) {
        // Both trees take the pass start before a current box replaces it.
        faceBank.search = faceBank.refit(start);
        edgeBank.search = edgeBank.refit(start);
        fitted = true;
      }
      for (const particle of feature)
        for (let at: number = 3 * particle; at < 3 * particle + 3; ++at) {
          start.position[at] = Math.min(position[at]!, predicted[at]!);
          start.predicted[at] = Math.max(position[at]!, predicted[at]!);
        }
      bank.search!(
        feature,
        bank.later ? owner + 1 : 0,
        (slot: number): void => {
          if (!shares(feature, bank.features[slot]!)) visit(slot);
        },
      );
    }

    return {
      begin,
      faces: (point: number, visit: (face: number) => void): void =>
        visitNear(faceBank, point, visit),
      edges: (edge: number, visit: (other: number) => void): void =>
        visitNear(edgeBank, edge, visit),
    };
  };
}

/** The features one kind of query looks through, and what each owner found. */
interface IBank {
  owners: readonly IndexedClothFeature[];
  features: readonly IndexedClothFeature[];

  /** Whether an owner looks only through the slots after its own. */
  later: boolean;
  refit: RefitIndexedClothSweptTree;
  search: IndexedClothSweptQuery | undefined;
  bounds: Float64Array;
  offsets: Uint32Array;
  slots: number[];
}

function openBank(
  owners: readonly IndexedClothFeature[],
  features: readonly IndexedClothFeature[],
  refit: RefitIndexedClothSweptTree,
  later: boolean,
): IBank {
  return {
    owners,
    features,
    later,
    refit,
    search: undefined,
    bounds: new Float64Array(6 * features.length),
    offsets: new Uint32Array(owners.length + 1),
    slots: [],
  };
}

function openBoxes(count: number): IndexedClothMoment {
  return {
    position: new Float64Array(3 * count),
    predicted: new Float64Array(3 * count),
    inverseMass: new Float64Array(0),
  };
}

function shares(a: IndexedClothFeature, b: IndexedClothFeature): boolean {
  for (const particle of a) if (b.includes(particle)) return true;
  return false;
}
