import { describe, expect, it } from "vitest";
import { passwordChangeSchema, profileSchema, registerSchema, usernameSchema } from "@/lib/validation/schemas";

describe("registerSchema", () => {
  const base = { display_name: "Ada Lovelace", email: "ada@example.com", password: "analytic1", confirm: "analytic1" };
  it("accepts a valid sign-up", () => expect(registerSchema.safeParse(base).success).toBe(true));
  it("rejects mismatched confirmation", () => {
    const r = registerSchema.safeParse({ ...base, confirm: "analytic2" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["confirm"]);
  });
  it("requires letters and numbers", () => {
    expect(registerSchema.safeParse({ ...base, password: "12345678", confirm: "12345678" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: "abcdefgh", confirm: "abcdefgh" }).success).toBe(false);
  });
  it("rejects invalid emails and short names", () => {
    expect(registerSchema.safeParse({ ...base, email: "nope" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, display_name: "A" }).success).toBe(false);
  });
});

describe("usernameSchema", () => {
  it("normalises to lower case", () => expect(usernameSchema.parse("Mood_Fan.01")).toBe("mood_fan.01"));
  it("rejects spaces, symbols and bad lengths", () => {
    for (const u of ["ab", "has space", "emoji🙂", "a".repeat(25), "dash-name"]) expect(usernameSchema.safeParse(u).success).toBe(false);
  });
  it("is optional in the profile form", () => expect(profileSchema.safeParse({ display_name: "Ada", username: "" }).success).toBe(true));
});

describe("passwordChangeSchema", () => {
  it("requires matching passwords", () => {
    expect(passwordChangeSchema.safeParse({ password: "newpass12", confirm: "newpass12" }).success).toBe(true);
    expect(passwordChangeSchema.safeParse({ password: "newpass12", confirm: "newpass13" }).success).toBe(false);
  });
});
