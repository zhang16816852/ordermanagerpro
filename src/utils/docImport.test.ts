import { describe, it, expect } from "vitest";
import { parseIsoLocal, DATE_ISSUE_LABELS, EDITABLE_DATE_FIELDS } from "./docImport";

describe("parseIsoLocal", () => {
  it("parses valid iso", () => {
    const d = parseIsoLocal("2026-09-01");
    expect(d?.getFullYear()).toBe(2026);
    expect(d?.getMonth()).toBe(8);
    expect(d?.getDate()).toBe(1);
  });
  it("returns undefined for invalid", () => {
    expect(parseIsoLocal(undefined)).toBeUndefined();
    expect(parseIsoLocal("abc")).toBeUndefined();
    expect(parseIsoLocal("not-a-date")).toBeUndefined();
  });
});

describe("DATE_ISSUE_LABELS", () => {
  it("has all fields", () => {
    expect(DATE_ISSUE_LABELS.order_date).toBe("採購日期");
    expect(DATE_ISSUE_LABELS.expected_date).toBe("預計到貨日");
    expect(DATE_ISSUE_LABELS.shipped_date).toBe("出貨日期");
  });
});

describe("EDITABLE_DATE_FIELDS", () => {
  it("contains order/expected only", () => {
    expect(EDITABLE_DATE_FIELDS).toEqual(["order_date", "expected_date"]);
  });
});
