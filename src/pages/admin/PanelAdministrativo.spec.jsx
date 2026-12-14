import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminUsuarios from "./AdminUsuarios";
import AdminContactos from "./AdminContactos";
import AdminPerfil from "./AdminPerfil";
import AdminOrdenes from "./AdminOrdenes";
import AdminReportes from "./AdminReportes";
import HomeAdmin from "./HomeAdmin";
import RutaProtegida from "../../components/RutaProtegida";
import { SesionContext } from "../../hooks/useSesion";
import { prepararSesion } from "../../test/sesion";
import { listarUsuarios, crearUsuario, editarUsuario, desactivarUsuario, consultarPerfil, editarPerfil } from "../../services/usuarios";
import { listarContactos } from "../../services/contacto";
import { listarVentas, consultarVenta, anularVenta } from "../../services/boletas";
import { clienteHttp } from "../../services/clienteHttp";
import { listarProductos } from "../../services/productos";
import { listarCategorias } from "../../services/categorias";
import { listarInventario } from "../../services/inventario";

vi.mock("../../services/usuarios", () => ({
  listarUsuarios: vi.fn(), crearUsuario: vi.fn(), editarUsuario: vi.fn(), desactivarUsuario: vi.fn(),
  consultarPerfil: vi.fn(), editarPerfil: vi.fn(),
}));
vi.mock("../../services/contacto", () => ({ listarContactos: vi.fn() }));
vi.mock("../../services/boletas", () => ({ listarVentas: vi.fn(), consultarVenta: vi.fn(), anularVenta: vi.fn() }));
vi.mock("../../services/productos", () => ({ listarProductos: vi.fn() }));
vi.mock("../../services/categorias", () => ({ listarCategorias: vi.fn() }));
vi.mock("../../services/inventario", () => ({ listarInventario: vi.fn() }));
vi.mock("../../services/clienteHttp", () => ({ clienteHttp: { get: vi.fn(), put: vi.fn() } }));

const cuenta = { id: 2, nombre: "Luz", apellido: "Prueba", run: "11222333-9", correo: "luz@example.test", rol: "CLIENTE", activo: true };
const detalle = { id: 1, productoId: 10, productoNombre: "Taladro", cantidad: 2, precioUnitario: 500, subtotal: 1000 };
const venta = { id: 5, usuarioNombre: "Luz Prueba", usuarioCorreo: cuenta.correo, fecha: "2026-12-12T13:00:00",
  estado: "EMITIDA", neto: 840, iva: 160, total: 1000, detalles: [detalle] };

beforeEach(() => {
  clienteHttp.get.mockResolvedValue([]);
  for (const mock of [listarUsuarios, listarContactos, listarVentas, listarProductos, listarCategorias, listarInventario]) {
    mock.mockResolvedValue([]);
  }
});
afterEach(() => { localStorage.clear(); vi.resetAllMocks(); vi.restoreAllMocks(); });

function abrir(elemento, rol = "ADMIN") {
  const usuario = rol ? prepararSesion(rol) : null;
  const activarSesion = vi.fn();
  const rechazarCredencial = vi.fn();
  render(<MemoryRouter initialEntries={["/admin"]}>
    <SesionContext.Provider value={{ usuario, activarSesion, rechazarCredencial, cerrarSesion: vi.fn() }}>
      <Routes>
        <Route element={<RutaProtegida rol="ADMIN" />}>
          <Route path="/admin" element={elemento} />
        </Route>
        <Route path="/" element={<p>Tienda cliente</p>} />
        <Route path="/vendedor/productos" element={<p>Catálogo vendedor</p>} />
        <Route path="/login" element={<p>Ingreso requerido</p>} />
      </Routes>
    </SesionContext.Provider>
  </MemoryRouter>);
  return { usuario, activarSesion, rechazarCredencial };
}

function cambiar(nombre, value) {
  fireEvent.change(screen.getByLabelText(nombre), { target: { value } });
}

it.each([["CLIENTE", "Tienda cliente"], ["VENDEDOR", "Catálogo vendedor"], [null, "Ingreso requerido"]])
("redirecciona desde Administración para %s sin pedir cuentas", (rol, destino) => {
  abrir(<AdminUsuarios />, rol);
  expect(screen.getByText(destino)).toBeInTheDocument();
  expect(listarUsuarios).not.toHaveBeenCalled();
});

it("lista usuarios, filtra y actualiza a una cuenta sin enviar RUN ni correo", async () => {
  const visita = userEvent.setup();
  listarUsuarios.mockResolvedValueOnce([cuenta]).mockResolvedValue([{ ...cuenta, nombre: "Lucía", rol: "VENDEDOR" }]);
  editarUsuario.mockResolvedValue({});
  const { usuario } = abrir(<AdminUsuarios />);
  expect(screen.getByText("Cargando usuarios…")).toBeInTheDocument();
  expect(await screen.findByText("Luz Prueba")).toBeInTheDocument();
  cambiar("Buscar usuarios", "sin coincidencia");
  expect(screen.getByText("No hay usuarios que coincidan.")).toBeInTheDocument();
  cambiar("Buscar usuarios", "cliente");
  await visita.click(screen.getByRole("button", { name: "Editar" }));
  expect(screen.getByLabelText("RUN")).toHaveAttribute("readonly");
  expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute("readonly");
  expect(screen.queryByLabelText("Contraseña")).not.toBeInTheDocument();
  cambiar("Nombre", "Lucía");
  await visita.selectOptions(screen.getByLabelText("Rol"), "VENDEDOR");
  await visita.click(screen.getByRole("button", { name: "Guardar usuario" }));
  expect(await screen.findByText("Usuario actualizado.")).toBeInTheDocument();
  expect(editarUsuario).toHaveBeenCalledExactlyOnceWith(2, { nombre: "Lucía", apellido: "Prueba", rol: "VENDEDOR", activo: true }, usuario.token);
  cambiar("Buscar usuarios", "");
  expect(await screen.findByText("Lucía Prueba")).toBeInTheDocument();
});

it("cancela un alta, muestra el 403 y permite volver a enviar un alta válida", async () => {
  const visita = userEvent.setup();
  const error = Object.assign(new Error("Permiso denegado"), { estado: 403 });
  crearUsuario.mockRejectedValueOnce(error).mockResolvedValueOnce({});
  const { rechazarCredencial, usuario } = abrir(<AdminUsuarios />);
  await visita.click(screen.getByRole("button", { name: "Crear usuario" }));
  await visita.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("heading", { name: "Nuevo usuario" })).not.toBeInTheDocument();
  expect(crearUsuario).not.toHaveBeenCalled();
  await visita.click(screen.getByRole("button", { name: "Crear usuario" }));
  for (const [campo, valor] of Object.entries({ Nombre: "Luz", Apellido: "Prueba", RUN: cuenta.run, "Correo electrónico": cuenta.correo, Contraseña: "abcd" })) cambiar(campo, valor);
  await visita.click(screen.getByRole("button", { name: "Guardar usuario" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Permiso denegado");
  expect(rechazarCredencial).toHaveBeenCalledWith(error, usuario.token);
  expect(screen.getByLabelText("Nombre")).toHaveValue("Luz");
  await visita.click(screen.getByRole("button", { name: "Guardar usuario" }));
  expect(await screen.findByText("Usuario creado.")).toBeInTheDocument();
  expect(crearUsuario).toHaveBeenLastCalledWith({ nombre: "Luz", apellido: "Prueba", run: cuenta.run, correo: cuenta.correo, password: "abcd", rol: "CLIENTE" }, usuario.token);
});

it("respeta la confirmación y recarga la cuenta desactivada", async () => {
  const visita = userEvent.setup();
  const confirmar = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  listarUsuarios.mockResolvedValueOnce([cuenta]).mockResolvedValue([{ ...cuenta, activo: false }]);
  desactivarUsuario.mockResolvedValue({});
  const { usuario } = abrir(<AdminUsuarios />);
  const accion = await screen.findByRole("button", { name: "Desactivar" });
  await visita.click(accion);
  expect(desactivarUsuario).not.toHaveBeenCalled();
  await visita.click(accion);
  expect(await screen.findByText("Inactivo")).toBeInTheDocument();
  expect(desactivarUsuario).toHaveBeenCalledExactlyOnceWith(2, usuario.token);
  expect(confirmar).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole("button", { name: "Desactivar" })).not.toBeInTheDocument();
});

it.each([401, 403])("maneja el %s de contactos y recupera el listado al reintentar", async (estado) => {
  const error = Object.assign(new Error("Consulta rechazada"), { estado });
  listarContactos.mockRejectedValueOnce(error).mockResolvedValueOnce([]);
  const { usuario, rechazarCredencial } = abrir(<AdminContactos />);
  expect(screen.getByText("Cargando mensajes…")).toBeInTheDocument();
  expect(await screen.findByRole("alert")).toHaveTextContent("Consulta rechazada");
  expect(rechazarCredencial).toHaveBeenCalledExactlyOnceWith(error, usuario.token);
  await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("No hay mensajes.")).toBeInTheDocument();
});

it("presenta un contacto recibido como artículo", async () => {
  listarContactos.mockResolvedValue([{ id: 1, nombre: cuenta.nombre, correo: cuenta.correo, asunto: "Cotización", mensaje: "Necesito una cotización" }]);
  abrir(<AdminContactos />);
  const articulo = await screen.findByRole("article");
  expect(within(articulo).getByRole("heading", { name: "Cotización" })).toBeInTheDocument();
  expect(articulo).toHaveTextContent("Necesito una cotización");
});

it("recupera el perfil tras un fallo y confirma la edición sin cambiar el correo", async () => {
  consultarPerfil.mockRejectedValueOnce(new Error("Perfil no disponible")).mockResolvedValueOnce(cuenta);
  editarPerfil.mockResolvedValue({ nombre: "Lucía", apellido: "Prueba" });
  const { activarSesion, usuario } = abrir(<AdminPerfil />);
  expect(screen.getByText("Cargando perfil…")).toBeInTheDocument();
  expect(await screen.findByRole("alert")).toHaveTextContent("Perfil no disponible");
  await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await screen.findByLabelText("Nombre");
  cambiar("Nombre", "Lucía");
  await userEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByText("Perfil actualizado.")).toBeInTheDocument();
  expect(editarPerfil).toHaveBeenCalledExactlyOnceWith({ nombre: "Lucía", apellido: "Prueba" }, usuario.token);
  expect(activarSesion).toHaveBeenCalledWith({ ...usuario, nombre: "Lucía", apellido: "Prueba" });
});

it("abre la boleta y recupera una anulación pendiente hasta confirmarla", async () => {
  const visita = userEvent.setup();
  listarVentas.mockResolvedValue([venta]);
  consultarVenta.mockResolvedValue(venta);
  anularVenta.mockResolvedValueOnce({ ...venta, estado: "ANULACION_PENDIENTE" }).mockResolvedValueOnce({ ...venta, estado: "ANULADA" });
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const { usuario } = abrir(<AdminOrdenes />);
  await visita.click(await screen.findByRole("button", { name: "Ver boleta #5" }));
  await visita.click(await screen.findByRole("button", { name: "Anular boleta" }));
  expect(await screen.findByText(/devolución sigue pendiente/)).toBeInTheDocument();
  await visita.click(screen.getByRole("button", { name: "Recuperar anulación" }));
  expect(await screen.findByText("Boleta anulada.")).toBeInTheDocument();
  expect(anularVenta.mock.calls).toEqual([[5, usuario.token], [5, usuario.token]]);
  expect(screen.queryByRole("button", { name: /anular boleta|recuperar anulación/i })).not.toBeInTheDocument();
});

it("muestra un detalle inválido y maneja el error de autorización de la consulta", async () => {
  const error = Object.assign(new Error("Sesión vencida"), { estado: 401 });
  listarVentas.mockResolvedValue([venta]);
  consultarVenta.mockResolvedValueOnce({ ...venta, id: 7 }).mockRejectedValueOnce(error);
  const { usuario, rechazarCredencial } = abrir(<AdminOrdenes />);
  const ver = await screen.findByRole("button", { name: "Ver boleta #5" });
  await userEvent.click(ver);
  expect(await screen.findByText("El detalle recibido es inválido.")).toBeInTheDocument();
  await userEvent.click(ver);
  expect(await screen.findByText("Sesión vencida")).toBeInTheDocument();
  expect(rechazarCredencial).toHaveBeenLastCalledWith(error, usuario.token);
});

it("agrupa ventas vigentes y filtra el historial por cliente", async () => {
  listarVentas.mockResolvedValue([venta, { ...venta, id: 6, estado: "ANULADA", usuarioCorreo: "otro@example.test" },
    { ...venta, id: 7, detalles: [{ ...detalle, cantidad: 1 }, { ...detalle, productoId: 11, productoNombre: "Sierra", cantidad: 1 }] }]);
  abrir(<AdminReportes />);
  expect(screen.getByText("Consultando ventas…")).toBeInTheDocument();
  expect(await screen.findByText("Taladro · 3 unidades")).toBeInTheDocument();
  expect(screen.getByText("Sierra · 1 unidades")).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText("Cliente"), cuenta.correo);
  expect(screen.getByText(/Boleta #5/)).toBeInTheDocument();
  expect(screen.queryByText(/Boleta #6/)).not.toBeInTheDocument();
});

it("muestra el estado vacío del reporte y el selector sin clientes", async () => {
  abrir(<AdminReportes />);
  expect(await screen.findByText("Sin ventas vigentes.")).toBeInTheDocument();
  expect(screen.getByLabelText("Cliente").options).toHaveLength(1);
});

it("actualiza las alertas de stock crítico del dashboard", async () => {
  listarInventario.mockResolvedValueOnce([]).mockResolvedValueOnce([
    { productoId: 1, productoNombre: "Martillo", productoSku: "M1", stockActual: 1, stockMinimo: 1 },
  ]).mockResolvedValue([]);
  abrir(<HomeAdmin />);
  expect(screen.getByRole("heading", { name: "Dashboard", level: 1 })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Mensajes de contacto" })).toHaveAttribute("href", "/admin/contactos");
  expect(await screen.findByText("Productos en o bajo el mínimo: 1")).toBeInTheDocument();
  expect(screen.getByText("Martillo")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Actualizar alertas" }));
  await waitFor(() => expect(screen.getByText("Productos en o bajo el mínimo: 0")).toBeInTheDocument());
  expect(screen.queryByText("Martillo")).not.toBeInTheDocument();
});
