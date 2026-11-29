import { describe, expect, it } from "vitest";
import { contractFields, contractIssues, emptyContract } from "@/lib/merchant-contract";

describe("contract draft validation", () => {
  const complete = () => ({ ...Object.fromEntries(contractFields.map(({ key }) => [key, "متفق عليه"])), commission: "12.5", start: "2026-11-29" }) as ReturnType<typeof emptyContract>;
  it("requires all agreed terms rather than silently assigning prices", () => {
    expect(contractIssues(emptyContract())).toHaveLength(contractFields.length);
    expect(contractIssues(complete())).toEqual([]);
  });
  it("rejects invalid commission without replacing it with a default", () => {
    for (const commission of ["-1", "101", "abc", "Infinity"]) expect(contractIssues({ ...complete(), commission })).toContain("commission");
    expect(contractIssues({ ...complete(), commission: "0" })).not.toContain("commission");
  });
  it("rejects nonexistent effective dates", () => {
    expect(contractIssues({ ...complete(), start: "2026-02-30" })).toContain("start");
  });
});