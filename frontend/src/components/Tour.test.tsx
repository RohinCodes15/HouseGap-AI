import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Tour } from "./Tour";

const at = (url: string) => render(<MemoryRouter initialEntries={[url]}><Tour /></MemoryRouter>);

describe("Tour", () => {
  it("shows nothing without a valid step", () => {
    at("/dashboard");
    expect(screen.queryByRole("region", { name: /guided tour/i })).toBeNull();
    at("/?tour=9");
    expect(screen.queryByRole("region", { name: /guided tour/i })).toBeNull();
  });

  it("links the first step forward only", () => {
    at("/?tour=1");
    expect(screen.getByText(/step 1 of 8/i)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Next" }).getAttribute("href")).toBe("/map?tour=2");
    expect(screen.queryByRole("link", { name: "Back" })).toBeNull();
  });

  it("ends on the city brief", () => {
    at("/email?tour=8");
    expect(screen.getByRole("link", { name: /city brief/i }).getAttribute("href")).toBe("/brief");
  });

  it("walks every page in order, ending on the city brief", () => {
    const pages = ["/", "/map", "/predict", "/predict", "/dashboard", "/neighbors", "/methodology", "/email"];
    pages.slice(0, -1).forEach((_, i) => {
      const { unmount } = at(`${pages[i]}?tour=${i + 1}`);
      expect(screen.getByRole("link", { name: "Next" }).getAttribute("href")).toBe(`${pages[i + 1]}?tour=${i + 2}`);
      unmount();
    });
  });
});
