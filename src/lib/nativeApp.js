// True only inside the store app (iOS/Android WebView), never in a browser.
// window.base44App is checked on every call; the launch flag is read once because
// in-app links drop the base44_native parameter.
let launchedFromStoreApp = false;

if (typeof window !== "undefined") {
  try {
    launchedFromStoreApp = new URLSearchParams(window.location.search).get("base44_native") === "1";
  } catch {
    launchedFromStoreApp = false;
  }
}

export function isNativeApp() {
  if (typeof window === "undefined") return false;
  if (window.base44App) return true;
  return launchedFromStoreApp;
}