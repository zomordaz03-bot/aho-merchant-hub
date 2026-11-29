import { describe, expect, it } from "vitest";
import { contractFileProblem, MAX_CONTRACT_BYTES } from "@/lib/contract-upload";
const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
describe("signed contract upload rules", () => {
  it("accepts a real PDF", () => expect(contractFileProblem(1000, pdf)).toBeNull());
  it("rejects a renamed non-PDF/image file", () => expect(contractFileProblem(1000, new Uint8Array([0x50, 0x4b, 3, 4]))).not.toBeNull());
  it("rejects files over 10 MB", () => expect(contractFileProblem(MAX_CONTRACT_BYTES + 1, pdf)).not.toBeNull());
});
