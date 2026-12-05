import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App.svelte";
import { openStore } from "../src/lib/store";
import type { Story } from "../src/lib/types";
import { HU } from "./fixtures";

let finish: (r: { story: Story; note?: string }) => void = () => {};
vi.mock("../src/lib/ai", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/ai")>()),
  generateStory: vi.fn(() => new Promise((resolve) => (finish = resolve))),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("App generate", () => {
  it("a story that arrives after a language switch is saved for the language it was written in", async () => {
    localStorage.setItem("tutor-lang", JSON.stringify("hu"));
    localStorage.setItem("tutor-ai", JSON.stringify({ provider: "openai", baseUrl: "https://x", model: "m" }));
    localStorage.setItem("tutor-ai-key", "k");
    const DE = { ...HU, lang: "de", stories: [{ ...HU.stories[0], id: "001-de", title: "Die Katze" }] };
    vi.stubGlobal("fetch", vi.fn((url: string) =>
      Promise.resolve(new Response(JSON.stringify(url.includes("/de.json") ? DE : HU), { status: 200 })),
    ));
    render(App);
    await fireEvent.click(await screen.findByText("✨ New story with your AI"));
    await fireEvent.change(await screen.findByLabelText("Learn"), { target: { value: "de" } });
    expect(await screen.findByText("🐈 Die Katze")).toBeTruthy();

    finish({ story: { ...HU.stories[0], id: "ai-1", title: "Az új mese", generated: true } });
    await new Promise((r) => setTimeout(r, 50));

    const items = screen.getAllByRole("listitem").map((li) => li.textContent ?? "");
    expect(items.some((t) => t.includes("Az új mese"))).toBe(false);
    expect(screen.getByText(/Az új mese/).textContent).toContain("hu");
    const store = await openStore();
    expect((await store.stories("de")).map((s) => s.id)).toEqual([]);
    expect((await store.stories("hu")).map((s) => s.id)).toEqual(["ai-1"]);
  });
});
