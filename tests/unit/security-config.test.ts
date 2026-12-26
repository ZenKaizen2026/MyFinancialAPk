import { describe, expect, it } from "vitest";
import { getTrustedOrigins, SECURITY_HEADERS } from "@/lib/security-config";

describe("security-config", () => {
  describe("SECURITY_HEADERS", () => {
    it("menetapkan header keamanan esensial OWASP", () => {
      const headerMap = new Map(SECURITY_HEADERS.map((h) => [h.key, h.value]));

      expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
      expect(headerMap.get("X-Frame-Options")).toBe("DENY");
      expect(headerMap.get("Referrer-Policy")).toBe(
        "strict-origin-when-cross-origin",
      );
      expect(headerMap.get("Permissions-Policy")).toContain("camera=()");
      expect(headerMap.get("Strict-Transport-Security")).toContain("max-age=");
    });
  });

  describe("getTrustedOrigins", () => {
    it("menyertakan localhost:3000 di lingkungan non-produksi", () => {
      const origins = getTrustedOrigins({ NODE_ENV: "development" });
      expect(origins).toContain("http://localhost:3000");
    });

    it("menormalisasi origin produksi dan preview Vercel tanpa duplikasi", () => {
      const origins = getTrustedOrigins({
        NODE_ENV: "production",
        BETTER_AUTH_URL: "https://myfinancial.vercel.app/api/auth",
        NEXT_PUBLIC_APP_URL: "https://myfinancial.vercel.app",
        VERCEL_URL: "myfinancial-git-feat-preview.vercel.app",
        VERCEL_PROJECT_PRODUCTION_URL: "myfinancial.vercel.app",
      });

      expect(origins).toEqual([
        "https://myfinancial.vercel.app",
        "https://myfinancial-git-feat-preview.vercel.app",
      ]);
      expect(origins).not.toContain("http://localhost:3000");
    });

    it("mengabaikan nilai URL yang tidak valid", () => {
      const origins = getTrustedOrigins({
        NODE_ENV: "production",
        BETTER_AUTH_URL: "http://[::1",
        NEXT_PUBLIC_APP_URL: "   ",
      });

      expect(origins).toEqual([]);
    });
  });
});
