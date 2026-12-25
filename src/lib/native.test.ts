import { beforeEach, describe, expect, it, vi } from "vitest";

const platform = { native: false };
const writeFile = vi.fn(async () => ({ uri: "file:///cache/r.pdf" }));
const share = vi.fn(async () => ({}));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => platform.native } }));
vi.mock("@capacitor/filesystem", () => ({ Filesystem: { writeFile }, Directory: { Cache: "CACHE" } }));
vi.mock("@capacitor/share", () => ({ Share: { share } }));

const { authRedirectUrl, saveFile, PUBLIC_URL } = await import("./native");

beforeEach(() => vi.clearAllMocks());

describe("authRedirectUrl", () => {
  it("uses the page's own address on the web", () => {
    platform.native = false;
    expect(authRedirectUrl("https://preview.example")).toBe("https://preview.example/auth");
  });
  it("uses the public website inside the app, where the page address is localhost", () => {
    platform.native = true;
    expect(authRedirectUrl("https://localhost")).toBe(`${PUBLIC_URL}/auth`);
  });
});

describe("saveFile", () => {
  it("downloads in the browser", async () => {
    platform.native = false;
    const download = vi.fn();
    await saveFile("r.pdf", "QUJD", download);
    expect(download).toHaveBeenCalledOnce();
    expect(writeFile).not.toHaveBeenCalled();
  });
  it("writes the file and opens the share sheet in the app", async () => {
    platform.native = true;
    const download = vi.fn();
    await saveFile("r.pdf", "QUJD", download);
    expect(download).not.toHaveBeenCalled();
    expect(writeFile).toHaveBeenCalledWith({ path: "r.pdf", data: "QUJD", directory: "CACHE" });
    expect(share).toHaveBeenCalledWith({ title: "r.pdf", files: ["file:///cache/r.pdf"] });
  });
  it("keeps a slash in a team name from being read as a folder", async () => {
    platform.native = true;
    await saveFile("A/B_vs_C\\D.pdf", "QUJD", vi.fn());
    expect(writeFile).toHaveBeenCalledWith({ path: "A-B_vs_C-D.pdf", data: "QUJD", directory: "CACHE" });
  });
});
