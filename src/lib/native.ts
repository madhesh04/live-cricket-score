// What differs between the website and the installed Android app.
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

/** The website's address. Inside the app the page's own address is https://localhost. */
export const PUBLIC_URL = import.meta.env.VITE_PUBLIC_URL || "https://neoscorer.vercel.app";

export const authRedirectUrl = (origin: string) =>
  `${Capacitor.isNativePlatform() ? PUBLIC_URL : origin}/auth`;

/**
 * Android's web view ignores browser downloads, so in the app the file is
 * written to the cache and handed to the share sheet.
 */
export async function saveFile(name: string, base64: string, download: () => void) {
  if (!Capacitor.isNativePlatform()) return download();
  // A slash in a team name would be read as a folder that does not exist.
  const path = name.replace(/[/\\]/g, "-");
  const { uri } = await Filesystem.writeFile({ path, data: base64, directory: Directory.Cache });
  await Share.share({ title: name, files: [uri] });
}

/** Android's back button goes back a screen, and leaves the app from the first one. */
export async function initBackButton() {
  if (!Capacitor.isNativePlatform()) return;
  const { App } = await import("@capacitor/app");
  await App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else void App.exitApp();
  });
}
