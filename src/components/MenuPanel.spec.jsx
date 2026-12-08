import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import MenuPanel from "./MenuPanel";

it("asocia el control móvil con el menú y anuncia si está abierto", async () => {
  const persona = userEvent.setup();
  render(<MenuPanel titulo="Menú de administración"><nav>Órdenes</nav></MenuPanel>);

  const boton = screen.getByRole("button", { name: "Menú de administración" });
  const contenido = document.getElementById(boton.getAttribute("aria-controls"));
  expect(contenido).toContainElement(screen.getByRole("navigation"));
  expect(boton).toHaveAttribute("aria-expanded", "false");

  await persona.click(boton);
  expect(boton).toHaveAttribute("aria-expanded", "true");
  expect(contenido).not.toHaveClass("d-none");

  await persona.click(boton);
  expect(boton).toHaveAttribute("aria-expanded", "false");
  expect(contenido).toHaveClass("d-none", "d-md-flex");
});
