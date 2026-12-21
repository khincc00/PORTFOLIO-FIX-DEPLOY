import { createHmac } from "crypto";
import { describe, expect, it } from "vitest";
import { bearerMatches, githubSignatureMatches, webhookShouldRevalidate } from "@/lib/downloads-revalidate";

const secret = "rahasia-panjang-untuk-tes";
const sign = (body: string, key = secret) => "sha256=" + createHmac("sha256", key).update(body).digest("hex");

describe("bearerMatches", () => {
  it("menerima token yang benar", () => {
    expect(bearerMatches(`Bearer ${secret}`, secret)).toBe(true);
  });
  it("menolak token salah, kosong, atau tanpa Bearer", () => {
    expect(bearerMatches("Bearer salah", secret)).toBe(false);
    expect(bearerMatches(null, secret)).toBe(false);
    expect(bearerMatches(secret, secret)).toBe(false);
  });
  it("menolak semua jika rahasia server kosong", () => {
    expect(bearerMatches("Bearer ", "")).toBe(false);
  });
});

describe("githubSignatureMatches", () => {
  const body = JSON.stringify({ action: "published" });
  it("menerima tanda tangan GitHub yang benar", () => {
    expect(githubSignatureMatches(body, sign(body), secret)).toBe(true);
  });
  it("menolak body yang diubah atau kunci lain", () => {
    expect(githubSignatureMatches(body + " ", sign(body), secret)).toBe(false);
    expect(githubSignatureMatches(body, sign(body, "kunci-lain"), secret)).toBe(false);
    expect(githubSignatureMatches(body, null, secret)).toBe(false);
  });
});

describe("webhookShouldRevalidate", () => {
  it("membuat ulang untuk release yang terbit/diubah/dihapus", () => {
    for (const action of ["published", "edited", "deleted"]) {
      expect(webhookShouldRevalidate("release", JSON.stringify({ action }))).toBe(true);
    }
  });
  it("mengabaikan ping, event lain, dan body rusak", () => {
    expect(webhookShouldRevalidate("ping", "{}")).toBe(false);
    expect(webhookShouldRevalidate("push", JSON.stringify({ action: "published" }))).toBe(false);
    expect(webhookShouldRevalidate("release", "bukan json")).toBe(false);
  });
});
