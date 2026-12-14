import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import FormularioUsuario from "./FormularioUsuario";

const cuenta = { nombre: "Ana", apellido: "Prueba", run: "11.222.333-9", correo: "ana@example.test" };

function crear(guardar, password, datos = cuenta, ocupado = false) {
  render(<FormularioUsuario cuenta={datos} ocupado={ocupado} guardar={guardar} />);
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: password } });
  fireEvent.submit(screen.getByRole("button", { name: "Guardar usuario" }).closest("form"));
}

it.each(["    ", "123", "12345678901"])("rechaza una contraseña de alta inválida (%j)", (password) => {
  const guardar = vi.fn();
  crear(guardar, password);
  expect(screen.getByRole("alert")).toHaveTextContent(/4 a 10 caracteres/);
  expect(guardar).not.toHaveBeenCalled();
});

it.each(["1234", "1234567890"])("admite la longitud de contraseña %j y normaliza RUN", (password) => {
  const guardar = vi.fn();
  crear(guardar, password);
  expect(screen.getByLabelText("RUN")).toHaveAccessibleDescription(/dígito verificador/);
  expect(guardar).toHaveBeenCalledExactlyOnceWith({ ...cuenta, run: "11222333-9", rol: "CLIENTE", password });
});

it("impide reenviar mientras se guarda y rechaza nombres de más de 255 caracteres", () => {
  const guardar = vi.fn();
  crear(guardar, "1234", { ...cuenta, nombre: "A".repeat(256) });
  expect(screen.getByRole("alert")).toHaveTextContent(/255 caracteres/);
  expect(guardar).not.toHaveBeenCalled();
});

it("ignora un envío mientras se guarda", () => {
  const guardar = vi.fn();
  crear(guardar, "1234", cuenta, true);
  expect(guardar).not.toHaveBeenCalled();
});
