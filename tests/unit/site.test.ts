import { describe, expect, it } from "vitest";
import { assertSiteConfig } from "@/config/site";
import { demo } from "@/data/demo";

describe("owner values", () => {
  const good = { domain: "https://codaq.example", contactEmail: "a@codaq.example", senderAddress: "b@codaq.example", legalName: "Someone" };
  it("stop the build, by name, while missing or wrong", () => {
    expect(() => assertSiteConfig({ domain: "", contactEmail: "", senderAddress: "", legalName: "" })).toThrow(
      /domain, contactEmail, senderAddress, legalName/,
    );
    expect(() => assertSiteConfig({ ...good, domain: "https://codaq.example/" })).toThrow(/domain/);
  });
  it("pass when complete", () => expect(() => assertSiteConfig(good)).not.toThrow());
});

describe("demo values", () => {
  it("read from the saved run, match the approved copy", () => {
    expect(demo).toMatchObject({ framesWithDog: 10, framesLookedAt: 12, sitFrames: 6, standFrames: 2, answer: "Not sure what this means." });
    expect(demo.bark.toFixed(2)).toBe("0.58");
    expect(demo.frames.filter((f) => f.dogFound)).toHaveLength(10);
    expect(demo.frames.filter((f) => f.behaviour === "sit")).toHaveLength(6);
  });
});
