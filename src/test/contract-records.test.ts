import { describe, expect, it } from "vitest";
import { parseContractRecords } from "@/lib/contract-records";

const pending = { id: "contract-1", title: "عقد تعاون", version: "1", status: "pending_signature", documentHash: "a".repeat(64), updatedAt: "2026-11-29T07:36:00Z", merchantSignedAt: null, platformSignedAt: null };
describe("merchant contract records", () => {
  it("reads paginated printed-contract records without fabricating digital signing evidence", () => {
    const approved = { id: "legacy", title: "عقد ورقي", version: "1.0", status: "approved", documentHash: null, signedAt: null, fileUrl: "https://www.aho-eg.com/private-contract" };
    expect(parseContractRecords({ items: [approved], hasMore: false })[0]?.status).toBe("approved");
    expect(parseContractRecords({ items: [approved] })[0]?.platformSignedAt).toBeUndefined();
  });
  it("rejects unsafe contract file links", () => {
    expect(() => parseContractRecords({ items: [{ ...pending, fileUrl: "javascript:alert(1)" }] })).toThrow();
  });
  it("does not fabricate an empty list from a malformed server reply", () => {
    expect(() => parseContractRecords({ success: true })).toThrow();
    expect(parseContractRecords([])).toEqual([]);
  });
  it("requires both signature timestamps for a completed contract", () => {
    expect(() => parseContractRecords([{ ...pending, status: "completed", merchantSignedAt: pending.updatedAt }])).toThrow();
    expect(parseContractRecords([{ ...pending, status: "completed", merchantSignedAt: pending.updatedAt, platformSignedAt: pending.updatedAt }])).toHaveLength(1);
  });
  it("does not report merchant signing without merchant evidence", () => {
    expect(() => parseContractRecords([{ ...pending, status: "merchant_signed" }])).toThrow();
  });
});