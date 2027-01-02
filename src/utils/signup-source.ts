const COOKIE_NAME = 'cresc_signup_source';
const MAX_LENGTH = 2048;

/**
 * How the visitor first found cresc.dev, as the JSON text the website's
 * signup-source.js left in a cookie. The server validates the content and
 * drops what it cannot use; nothing here may get in the way of signing up.
 */
export function readSignupSource(
  cookies: string = document.cookie,
): string | undefined {
  const entry = cookies
    .split('; ')
    .find((cookie) => cookie.startsWith(`${COOKIE_NAME}=`));
  if (!entry) {
    return undefined;
  }
  try {
    const value = decodeURIComponent(entry.slice(COOKIE_NAME.length + 1));
    return value && value.length <= MAX_LENGTH ? value : undefined;
  } catch {
    return undefined;
  }
}
