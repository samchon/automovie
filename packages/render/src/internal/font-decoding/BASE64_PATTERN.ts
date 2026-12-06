/**
 * RFC 4648 section 4 base64: the standard alphabet in padded four-character
 * groups.
 */
export const BASE64_PATTERN: RegExp =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
