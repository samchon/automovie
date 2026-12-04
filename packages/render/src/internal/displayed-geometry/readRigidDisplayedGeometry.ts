import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { readCollisionTopology } from "../collision-inspection/readCollisionTopology";
import type { IStockBoxGeometry } from "./IStockBoxGeometry";
import type { IRigidGeometry } from "./IRigidGeometry";
import type { IStockBoxReading } from "./IStockBoxReading";
import { readStockDisplayedBox } from "./readStockDisplayedBox";
import { readDisplayedBox } from "./readDisplayedBox";

/*
 * Stock display admission shared with the posed vertex reader.
 */
/**
 * Read the rigid geometry's local box proof and drawn topology together.
 * A stock box's small buffers can be compared with the geometry's last
 * reading before repeating either proof, including edits to raw attributes
 * that did not increment a Three buffer version. The placement and appearance
 * still belong to each sampled mesh.
 */
export function readRigidDisplayedGeometry(geometry: IStockBoxGeometry): IRigidGeometry {
  const stock: IStockBoxReading | undefined = readStockDisplayedBox(geometry);
  if (stock === undefined)
    return {
      topology: readCollisionTopology(geometry),
      localBox: readDisplayedBox(geometry),
    };
  return (stock.geometry ??= {
    topology: readCollisionTopology(geometry),
    localBox: stock.localBox,
  });
}
