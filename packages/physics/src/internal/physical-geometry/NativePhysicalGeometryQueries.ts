import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { projectNativePhysicalGeometry } from "./projectNativePhysicalGeometry";
import { readNativePhysicalGeometryContact } from "./readNativePhysicalGeometryContact";
import { readNativePhysicalGeometryMinimumY } from "./readNativePhysicalGeometryMinimumY";

/**
 * Marks a provider whose own methods can reuse prepared shape geometry.
 *
 * Proxies and injected methods retain their receiver and argument list.
 */
export class NativePhysicalGeometryQueries
  implements IAutoMoviePreparePhysicalGeometry.IQueries
{
  declare private readonly native: true;
  private static readonly instances: WeakSet<object> = new WeakSet();

  public static readonly contactMethod: IAutoMoviePreparePhysicalGeometry.IQueries["contact"] =
    readNativePhysicalGeometryContact;
  public static readonly projectMethod: IAutoMoviePreparePhysicalGeometry.IQueries["project"] =
    projectNativePhysicalGeometry;
  public static readonly minimumYMethod: IAutoMoviePreparePhysicalGeometry.IQueries["minimumY"] =
    readNativePhysicalGeometryMinimumY;

  public contact: IAutoMoviePreparePhysicalGeometry.IQueries["contact"] =
    readNativePhysicalGeometryContact;

  public minimumY: IAutoMoviePreparePhysicalGeometry.IQueries["minimumY"] =
    readNativePhysicalGeometryMinimumY;

  public project: IAutoMoviePreparePhysicalGeometry.IQueries["project"] =
    projectNativePhysicalGeometry;

  public constructor() {
    NativePhysicalGeometryQueries.instances.add(this);
  }

  /** Inspect the owned data method without invoking a getter. */
  public static stock<Key extends "contact" | "minimumY" | "project">(
    geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact" | Key>,
    key: Key,
    method: IAutoMoviePreparePhysicalGeometry.IQueries[Key],
  ): boolean {
    return (
      NativePhysicalGeometryQueries.instances.has(geometry) &&
      Object.getOwnPropertyDescriptor(geometry, key)?.value === method
    );
  }
}
