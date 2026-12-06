/**
 * App-link association files for the Kora mobile app (MOB-WEB-01). Values come from the
 * environment so each deployment (staging, production) vouches only for its own app build:
 *
 *   MOBILE_APPLE_APP_IDS        comma-separated "<TeamID>.<bundle id>", e.g. "ABCDE12345.cx.kora.app.staging"
 *   MOBILE_ANDROID_PACKAGE      e.g. "cx.kora.app.staging"
 *   MOBILE_ANDROID_CERT_SHA256  comma-separated signing-certificate fingerprints ("AA:BB:…")
 *
 * Unset → the file is not served (404), so nothing ships with placeholder ids.
 * `applinks` lists the deep-link paths (M03); passkeys use `webcredentials`.
 */

const APPLE_APP_ID = /^[A-Z0-9]{10}\.[A-Za-z0-9.-]+$/;
const ANDROID_PACKAGE = /^[a-zA-Z][\w]*(\.[a-zA-Z][\w]*)+$/;
const SHA256 = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

function list(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Paths the app opens (research/mobile/design/navigation.md §4). Anything else under /app/** also
 * opens the app, which shows an "Open on web" page for screens it doesn't have yet.
 */
export const APP_LINK_COMPONENTS: { "/": string; comment?: string }[] = [
  { "/": "/accept-invite", comment: "Invitation" },
  { "/": "/reset-password", comment: "Password reset" },
  { "/": "/verify-email", comment: "Email verification" },
  { "/": "/app", comment: "Console home" },
  { "/": "/app/*", comment: "Console pages" },
];

export function appleAppSiteAssociation(env: Record<string, string | undefined> = process.env) {
  const appIDs = list(env.MOBILE_APPLE_APP_IDS).filter((id) => APPLE_APP_ID.test(id));
  if (appIDs.length === 0) return null;
  return {
    applinks: { details: [{ appIDs, components: APP_LINK_COMPONENTS }] },
    webcredentials: { apps: appIDs },
  };
}

export function assetLinks(env: Record<string, string | undefined> = process.env) {
  const packageName = (env.MOBILE_ANDROID_PACKAGE ?? "").trim();
  const fingerprints = list(env.MOBILE_ANDROID_CERT_SHA256)
    .map((fp) => fp.toUpperCase())
    .filter((fp) => SHA256.test(fp));
  if (!ANDROID_PACKAGE.test(packageName) || fingerprints.length === 0) return null;
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls", "delegate_permission/common.get_login_creds"],
      target: { namespace: "android_app", package_name: packageName, sha256_cert_fingerprints: fingerprints },
    },
  ];
}
