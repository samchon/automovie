/**
 * A name that Windows gives to a device, with or without an extension.
 *
 * @reference Microsoft, "Naming Files, Paths, and Namespaces", reserved names:
 *   https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file
 */
export const WINDOWS_DEVICE_NAME: RegExp =
  /^(?:con|prn|aux|nul|(?:com|lpt)[1-9\u00B9\u00B2\u00B3]) *(?:\.|$)/iu;
