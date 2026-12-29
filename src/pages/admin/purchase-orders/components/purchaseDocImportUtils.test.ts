import { describe, it, expect } from "vitest";
import { toNumberOrUndef, toIntOrUndef, itemAmount, groupAmount, itemLabel, parseIsoLocal, DATE_ISSUE_LABELS } from "./purchaseDocImportUtils";

describe("toNumberOrUndef", () => {
  it("handles empty/nan", () => {
    expect(toNumberOrUndef("")).toBeUndefined();
    expect(toNumberOrUndef("abc")).toBeUndefined();
    expect(toNumberOrUndef("  ")).toBeUndefined();
  });
  it("parses numbers", () => {
    expect(toNumberOrUndef("  42 ")).toBe(42);
    expect(toNumberOrUndef("3.5")).toBe(3.5);
  });
});

describe("toIntOrUndef", () => {
  it("truncates", () => {
    expect(toIntOrUndef("3.9")).toBe(3);
    expect(toIntOrUndef("")).toBeUndefined();
  });
});

describe("itemAmount/groupAmount", () => {
  it("computes", () => {
    const item = { quantity: 2, unit_cost: 3 } as any;
    expect(itemAmount(item)).toBe(6);
    expect(groupAmount([item, { quantity: 1, unit_cost: 4 } as any])).toBe(10);
  });
});

describe("itemLabel", () => {
  it("falls back", () => {
    expect(itemLabel({ vendor_product_id: "V1" } as any)).toBe("V1");
    expect(itemLabel({} as any)).toBe("（未命名品項）");
  });
});

describe("re-export shared helpers", () => {
  it("parseIsoLocal available", () => {
    expect(parseIsoLocal("2026-01-02")?.getDate()).toBe(2);
  });
  it("DATE_ISSUE_LABELS available", () => {
    expect(DATE_ISSUE_LABELS.order_date).toBe("採購日期");
  });
});
