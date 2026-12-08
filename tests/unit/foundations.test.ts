import { describe, expect, it } from "vitest";
import { TRANSLATIONS } from "@/data/translations";

describe("foundation sample", () => {
  it("keeps the three customer-facing locales", () => {
    expect(Object.keys(TRANSLATIONS).sort()).toEqual(["en", "ms", "zh"]);
    expect(TRANSLATIONS.en.brandTagline).toBeTruthy();
    expect(TRANSLATIONS.ms.brandTagline).toBeTruthy();
    expect(TRANSLATIONS.zh.brandTagline).toBeTruthy();
  });
});
