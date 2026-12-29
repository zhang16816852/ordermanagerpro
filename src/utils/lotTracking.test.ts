import { describe, it, expect } from "vitest";
import { trackingModeOf, parseSerials, isLotValid, isReceiveValid, invalidReceiveItems } from "./lotTracking";

describe("trackingModeOf", () => {
  it("returns none when missing", () => {
    expect(trackingModeOf(null)).toBe("none");
    expect(trackingModeOf({})).toBe("none");
  });
  it("returns mode when present", () => {
    expect(trackingModeOf({ tracking_mode: "serial" })).toBe("serial");
    expect(trackingModeOf({ tracking_mode: "batch" })).toBe("batch");
  });
});

describe("parseSerials", () => {
  it("splits and trims non-empty", () => {
    expect(parseSerials("a\n b \n\nc")).toEqual(["a", "b", "c"]);
  });
});

describe("isLotValid", () => {
  it("none always valid", () => {
    expect(isLotValid(null, "none", 5)).toBe(true);
  });
  it("serial requires exact count", () => {
    expect(isLotValid({ mode: "serial", serials: ["s1", "s2"] }, "serial", 2)).toBe(true);
    expect(isLotValid({ mode: "serial", serials: ["s1"] }, "serial", 2)).toBe(false);
    expect(isLotValid({ mode: "serial", serials: ["", "s2"] }, "serial", 2)).toBe(false);
  });
  it("batch requires non-empty number", () => {
    expect(isLotValid({ mode: "batch", batch_number: "B1" }, "batch", 3)).toBe(true);
    expect(isLotValid({ mode: "batch", batch_number: "  " }, "batch", 3)).toBe(false);
    expect(isLotValid(null, "batch", 3)).toBe(false);
  });
});

describe("isReceiveValid", () => {
  const items = [{ id: "i1", received_quantity: 0, variant: { tracking_mode: "serial" as const } }];
  it("valid when qty unchanged", () => {
    expect(isReceiveValid(items, { i1: 0 }, {})).toBe(true);
  });
  it("invalid when serial lot missing for changed qty", () => {
    expect(isReceiveValid(items, { i1: 2 }, {})).toBe(false);
    expect(isReceiveValid(items, { i1: 2 }, { i1: { mode: "serial", serials: ["s1", "s2"] } })).toBe(true);
  });
  it("none tracking never blocks", () => {
    const noneItems = [{ id: "i2", received_quantity: 0, variant: { tracking_mode: "none" as const } }];
    expect(isReceiveValid(noneItems, { i2: 3 }, {})).toBe(true);
  });
});

describe("invalidReceiveItems", () => {
  it("returns offending items", () => {
    const items = [{ id: "i1", received_quantity: 0, variant: { tracking_mode: "serial" as const } }];
    const res = invalidReceiveItems(items, { i1: 2 }, {});
    expect(res).toHaveLength(1);
    expect(res[0].id).toBe("i1");
  });
});
