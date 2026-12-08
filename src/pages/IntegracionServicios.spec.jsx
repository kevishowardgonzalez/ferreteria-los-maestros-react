import { afterEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { SesionContext } from "../hooks/useSesion";
import { respuestaSesion } from "../test/sesion";
import { crearUsuario, editarPerfil } from "../services/usuarios";
import MetricasAdmin, { resumirVentas } from "./admin/MetricasAdmin";
import PerfilCliente from "./cliente/PerfilCliente";
import { guardarSesion } from "../utils/persistencia";
import Contacto from "./Contacto";
import Foro from "./Foro";

const responder = (datos, status = 200) => new Response(JSON.stringify(datos), { status });
afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("crea cuentas por REST y edita el perfil mediante el JWT de su titular", async () => {
  const fetch = vi.fn().mockImplementation(() => Promise.resolve(responder({})));
  vi.stubGlobal("fetch", fetch);
  const alta = { nombre: "QA", apellido: "Cuenta", correo: "qa@example.test", rol: "CLIENTE" };
  await crearUsuario(alta, "admin-qa");
  await editarPerfil({ nombre: "Nuevo", apellido: "Nombre" }, "cliente-qa");
  expect(fetch.mock.calls[0][0]).toMatch(/\/api\/v1\/usuarios$/);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual(alta);
  expect(fetch.mock.calls[1][0]).toMatch(/\/usuarios\/me$/);
  expect(fetch.mock.calls[1][1].headers.get("Authorization")).toBe("Bearer cliente-qa");
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ nombre: "Nuevo", apellido: "Nombre" });
});

it("Contacto conserva el formulario ante un rechazo y confirma solo después de un 201", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(responder({ mensaje: "Servicio temporalmente no disponible" }, 503))
    .mockResolvedValueOnce(responder({ id: 3 }, 201));
  vi.stubGlobal("fetch", fetch);
  render(<Contacto />);
  const usuario = userEvent.setup();
  await usuario.type(screen.getByLabelText("Nombre completo"), "Cliente QA");
  await usuario.type(screen.getByLabelText("Correo electrónico"), "qa@example.test");
  await usuario.type(screen.getByLabelText("Asunto"), "Consulta QA");
  await usuario.type(screen.getByLabelText("Mensaje o consulta"), "¿Pueden confirmar la información?");
  await usuario.click(screen.getByRole("button", { name: "Enviar mensaje" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Servicio temporalmente no disponible");
  expect(screen.getByLabelText("Asunto")).toHaveValue("Consulta QA");
  await usuario.click(screen.getByRole("button", { name: "Enviar mensaje" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Mensaje recibido");
  expect(screen.getByLabelText("Asunto")).toHaveValue("");
});

it("muestra publicaciones y comentarios sin ofrecer moderación a CLIENTE", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(responder([
    { id: 1, titulo: "Consulta de herramientas", contenido: "¿Cuál recomiendan?", autorNombre: "QA",
      comentarios: [{ id: 2, contenido: "Compara materiales.", autorNombre: "Equipo" }] },
  ])));
  render(<SesionContext.Provider value={{ usuario: respuestaSesion("CLIENTE"), rechazarCredencial: vi.fn() }}>
    <MemoryRouter><Foro /></MemoryRouter>
  </SesionContext.Provider>);
  expect(await screen.findByText("Compara materiales.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Eliminar publicación" })).not.toBeInTheDocument();
});

it("el reporte excluye ingresos anulados y pendientes", () => {
  expect(resumirVentas([{ estado: "EMITIDA", total: 100 }, { estado: "ANULADA", total: 700 },
    { estado: "ANULACION_PENDIENTE", total: 99 }])).toEqual({ emitidas: 1, anuladas: 1, pendientes: 1, ingresos: 100n });
});

it("el perfil muestra la cuenta de la API y persiste solo nombre y apellido", async () => {
  const sesion = respuestaSesion();
  guardarSesion(sesion);
  const activarSesion = vi.fn();
  const fetch = vi.fn().mockResolvedValueOnce(responder({ nombre: "Cuenta", apellido: "Real", correo: sesion.correo }))
    .mockResolvedValueOnce(responder({ nombre: "Nuevo", apellido: "Real", correo: sesion.correo }));
  vi.stubGlobal("fetch", fetch);
  render(<SesionContext.Provider value={{ usuario: sesion, activarSesion, rechazarCredencial: vi.fn() }}>
    <MemoryRouter><PerfilCliente /></MemoryRouter>
  </SesionContext.Provider>);
  const nombre = await screen.findByLabelText("Nombre", { exact: true });
  expect(nombre).toHaveValue("Cuenta");
  expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute("readonly");
  await userEvent.clear(nombre);
  await userEvent.type(nombre, "Nuevo");
  await userEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByText("Perfil actualizado.")).toBeInTheDocument();
  expect(activarSesion).toHaveBeenCalledWith({ ...sesion, nombre: "Nuevo", apellido: "Real" });
});

it("el dashboard separa un cero real de una API indisponible", async () => {
  vi.stubGlobal("fetch", vi.fn().mockImplementation((ruta) => Promise.resolve(
    ruta.includes("/usuarios") ? responder({ mensaje: "Usuarios no disponible" }, 503) : responder([]))));
  render(<SesionContext.Provider value={{ usuario: respuestaSesion("ADMIN"), rechazarCredencial: vi.fn() }}>
    <MetricasAdmin />
  </SesionContext.Provider>);
  expect(await screen.findByText("Usuarios no disponible")).toBeInTheDocument();
  expect(screen.queryByText("Usuarios", { exact: true })).not.toBeInTheDocument();
  expect(await screen.findByText("$0", { exact: true })).toBeInTheDocument();
});
