import { describe, expect, it } from "vitest";
import { compareVersions, detectOs, formatSize, groupDownloads, toDownloadItem, versionFromTag, type GithubRelease } from "@/lib/downloads";

const release = (over: Partial<GithubRelease>): GithubRelease => ({
  tag_name: "mg-pro-comp-v1.0.0",
  name: "MG Pro Comp 1.0.0",
  body: "**Kategori:** Plugin · Audio (MG Designs)\n**Platform:** macOS (AU/VST3) · Windows (VST3)\n\nLihat detail.",
  html_url: "https://github.com/khincc00/apps-plugin/releases/tag/mg-pro-comp-v1.0.0",
  published_at: "2026-12-21T04:56:46Z",
  assets: [
    { name: "MG.PRO.COMP-1.0.0-Windows.zip", size: 5726985, browser_download_url: "https://x/win.zip" },
    { name: "MG-PRO-COMP-1.0.0-macOS.zip", size: 24083058, browser_download_url: "https://x/mac.zip" },
  ],
  ...over,
});

describe("versionFromTag", () => {
  it("mengambil versi dari akhir tag", () => {
    expect(versionFromTag("mg-pro-comp-v1.0.0")).toBe("1.0.0");
    expect(versionFromTag("rima-studio-v2.0")).toBe("2.0");
    expect(versionFromTag("tanpa-versi")).toBeNull();
  });
});

describe("detectOs", () => {
  it("menebak platform dari nama file", () => {
    expect(detectOs("Khin.Voice-5.0.0-arm64.dmg")).toBe("macos");
    expect(detectOs("RIMA-Plugins-Mac-Installer-2.0.0.pkg")).toBe("macos");
    expect(detectOs("RIMA-Plugins-Windows-Setup-2.0.0.exe")).toBe("windows");
    expect(detectOs("reference_color.lua")).toBe("obs");
    expect(detectOs("VirtualLaunchpad-1.1.0-Android.apk")).toBe("android");
  });
});

describe("toDownloadItem", () => {
  it("membaca kategori, platform, versi, dan mengurutkan file macOS dulu", () => {
    const item = toDownloadItem(release({}));
    expect(item).toMatchObject({
      title: "MG Pro Comp",
      version: "1.0.0",
      kind: "plugin",
      category: "Audio (MG Designs)",
      platform: "macOS (AU/VST3) · Windows (VST3)",
    });
    expect(item.files.map((f) => f.label)).toEqual(["macOS · .zip", "Windows · .zip"]);
  });

  it("membuang nomor versi dari tengah judul", () => {
    const item = toDownloadItem(release({ tag_name: "rima-plugins-v2.0.0", name: "RIMA Plugins 2.0.0 (RIMA MUSIC, RIMA SING)" }));
    expect(item.title).toBe("RIMA Plugins (RIMA MUSIC, RIMA SING)");
  });

  it("memakai nama file bila dua tombol labelnya kembar", () => {
    const item = toDownloadItem(
      release({
        assets: [
          { name: "DigitalAudioHub-3.0.0.dmg", size: 1, browser_download_url: "https://x/a.dmg" },
          { name: "AVHubDriver-3.0.0.dmg", size: 1, browser_download_url: "https://x/b.dmg" },
        ],
      }),
    );
    expect(item.files.map((f) => f.label)).toEqual(["AVHubDriver · .dmg", "DigitalAudioHub · .dmg"]);
  });

  it("memberi kategori Lainnya bila isi release tidak punya baris Kategori", () => {
    expect(toDownloadItem(release({ body: null })).category).toBe("Lainnya");
  });
});

describe("groupDownloads", () => {
  it("mengelompokkan Apps sebelum Plugins dan melewati draft serta release tanpa file", () => {
    const groups = groupDownloads([
      release({}),
      release({ tag_name: "khin-voice-v5.0.0", name: "Khin Voice 5.0.0", body: "**Kategori:** App · Audio" }),
      release({ tag_name: "draft-v1.0.0", draft: true }),
      release({ tag_name: "kosong-v1.0.0", assets: [] }),
    ]);
    expect(groups.map((g) => `${g.kind}:${g.label}`)).toEqual(["app:Audio", "plugin:Audio (MG Designs)"]);
    expect(groups[0].items[0].title).toBe("Khin Voice");
  });
});

describe("groupDownloads versi terbaru", () => {
  it("hanya menampilkan versi terbaru tiap produk, termasuk urutan angka 1.10 > 1.9", () => {
    const groups = groupDownloads([
      release({ tag_name: "mg-eq-v1.0.0", name: "MG EQ 1.0.0", body: "**Kategori:** App · Audio" }),
      release({ tag_name: "mg-eq-v1.9.0", name: "MG EQ 1.9.0", body: "**Kategori:** App · Audio" }),
      release({ tag_name: "mg-eq-v1.10.0", name: "MG EQ 1.10.0", body: "**Kategori:** App · Audio" }),
      release({ tag_name: "mg-eq-v1.2.0", name: "MG EQ 1.2.0", body: "**Kategori:** App · Audio" }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].items).toHaveLength(1);
    expect(groups[0].items[0].version).toBe("1.10.0");
  });

  it("tetap menampilkan produk yang berbeda", () => {
    const groups = groupDownloads([
      release({ tag_name: "a-v2.0.0", name: "Alpha 2.0.0", body: "**Kategori:** App · Audio" }),
      release({ tag_name: "a-v1.0.0", name: "Alpha 1.0.0", body: "**Kategori:** App · Audio" }),
      release({ tag_name: "b-v1.0.0", name: "Beta 1.0.0", body: "**Kategori:** App · Audio" }),
    ]);
    const items = groups.flatMap((g) => g.items).map((i) => `${i.title} ${i.version}`);
    expect(items.sort()).toEqual(["Alpha 2.0.0", "Beta 1.0.0"]);
  });
});

describe("compareVersions", () => {
  it("membandingkan secara numerik per bagian", () => {
    expect(compareVersions("1.10.0", "1.9.2")).toBeGreaterThan(0);
    expect(compareVersions("2.0", "2.0.0")).toBe(0);
    expect(compareVersions("0.4.1", "1.0.0")).toBeLessThan(0);
  });
});

describe("formatSize", () => {
  it("menampilkan ukuran yang mudah dibaca", () => {
    expect(formatSize(24083058)).toBe("23 MB");
    expect(formatSize(1258291)).toBe("1.2 MB");
    expect(formatSize(40960)).toBe("40 KB");
  });
});
