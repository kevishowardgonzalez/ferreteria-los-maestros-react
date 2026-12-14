import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import SesionProvider from "./SesionProvider";
import { useSesion } from "../hooks/useSesion";
import { respuestaSesion } from "../test/sesion";
import { guardarSesion, obtenerSesion } from "../utils/persistencia";

function abrir() {
  let sesion;
  function Vista() {
    sesion = useSesion();
    return <p>{sesion.usuario?.rol ?? "Sin sesión"}</p>;
  }
  render(<SesionProvider><Vista /></SesionProvider>);
  return () => sesion;
}

afterEach(() => { localStorage.clear(); vi.useRealTimers(); });

it("recupera la sesión guardada y la elimina al vencimiento", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));
  guardarSesion(respuestaSesion("CLIENTE", {}, Math.floor(Date.now() / 1000) + 5));
  abrir();
  expect(screen.getByText("CLIENTE")).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(5000));
  expect(screen.getByText("Sin sesión")).toBeInTheDocument();
  expect(obtenerSesion()).toBeNull();
});

it("ignora el 403 y un 401 de una credencial anterior, pero cierra ante el 401 vigente", () => {
  const usuario = respuestaSesion();
  guardarSesion(usuario);
  const sesion = abrir();
  act(() => {
    sesion().rechazarCredencial({ estado: 403 }, usuario.token);
    sesion().rechazarCredencial({ estado: 401 }, "credencial-anterior");
  });
  expect(obtenerSesion()).toEqual(usuario);
  act(() => sesion().rechazarCredencial({ estado: 401 }, usuario.token));
  expect(screen.getByText("Sin sesión")).toBeInTheDocument();
  expect(obtenerSesion()).toBeNull();
});
