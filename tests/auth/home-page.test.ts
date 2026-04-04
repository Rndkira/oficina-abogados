import { describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

import Home from "@/app/page";

describe("Home root redirect boundary", () => {
  it("redirige runtime de / a /dashboard", () => {
    Home();

    expect(redirectMock).toHaveBeenCalledWith("/dashboard");
  });
});
