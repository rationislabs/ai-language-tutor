import { render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App.svelte";
import { HU } from "./fixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("Library status", () => {
  it("a story's done mark is announced in words", async () => {
    localStorage.setItem("tutor-lang", JSON.stringify("hu"));
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(JSON.stringify(HU), { status: 200 }))));
    render(App);
    const item = await screen.findByRole("button", { name: /A macska/ });
    expect(item.textContent).toContain("not done");
  });
});
