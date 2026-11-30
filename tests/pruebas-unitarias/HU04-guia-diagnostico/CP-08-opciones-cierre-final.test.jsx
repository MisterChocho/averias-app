import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderGuia } from "./helpers/guia-test-utils";

describe("Visualización de opciones de cierre final.", () => {
  it("CP-08", () => {
    renderGuia();

    expect(
      screen.getByRole("button", { name: "Resuelta" })
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "No resuelta" })
    ).toBeVisible();
  });
});
