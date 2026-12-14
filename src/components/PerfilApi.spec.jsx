import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import PerfilApi from "./PerfilApi";
import SesionProvider from "./SesionProvider";
import { prepararSesion } from "../test/sesion";
import { consultarPerfil, editarPerfil } from "../services/usuarios";

vi.mock("../services/usuarios", () => ({ consultarPerfil: vi.fn(), editarPerfil: vi.fn() }));
afterEach(() => { localStorage.clear(); vi.resetAllMocks(); });

it("asocia los datos de perfil y rechaza un apellido por encima del límite sin llamar a la API", async () => {
  prepararSesion();
  consultarPerfil.mockResolvedValue({ nombre: "Ana", apellido: "Prueba", correo: "ana@example.test" });
  render(<SesionProvider><PerfilApi /></SesionProvider>);
  const apellido = await screen.findByLabelText("Apellido");
  expect(apellido).toHaveAttribute("autocomplete", "family-name");
  expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute("readonly");
  fireEvent.change(apellido, { target: { value: "A".repeat(256) } });
  fireEvent.submit(apellido.closest("form"));
  expect(screen.getByRole("alert")).toHaveTextContent(/255 caracteres/);
  expect(editarPerfil).not.toHaveBeenCalled();
});
