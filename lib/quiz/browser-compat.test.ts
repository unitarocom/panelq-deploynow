import { describe, expect, it } from "vitest";
import { getIOSVersion, requiresTextOnlyCompatibility } from "./browser-compat";

describe("iOS participant compatibility", () => {
  it("sends iOS 15 Safari and Chrome to the text-only version", () => {
    const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 15_2_1 like Mac OS X) AppleWebKit/605.1.15 Version/15.2 Mobile/15E148 Safari/604.1";
    const chrome = "Mozilla/5.0 (iPhone; CPU iPhone OS 15_7_9 like Mac OS X) AppleWebKit/605.1.15 CriOS/120.0 Mobile/15E148 Safari/604.1";

    expect(getIOSVersion(safari)).toEqual({ major: 15, minor: 2, patch: 1 });
    expect(requiresTextOnlyCompatibility(safari)).toBe(true);
    expect(requiresTextOnlyCompatibility(chrome)).toBe(true);
  });

  it("also covers iPad desktop-style user agents", () => {
    const ipad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/15.2 Mobile/15E148 Safari/604.1";

    expect(getIOSVersion(ipad)).toEqual({ major: 15, minor: 2, patch: 0 });
    expect(requiresTextOnlyCompatibility(ipad)).toBe(true);
  });

  it("keeps supported iOS and non-iOS browsers on the normal version", () => {
    const ios164 = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 Version/16.4 Mobile/15E148 Safari/604.1";
    const android = "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36";

    expect(requiresTextOnlyCompatibility(ios164)).toBe(false);
    expect(requiresTextOnlyCompatibility(android)).toBe(false);
  });
});
