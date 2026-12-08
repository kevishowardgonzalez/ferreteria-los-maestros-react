import { respuestaSesion } from "../test/sesion";
// src/components/Checkout.spec.jsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Checkout from "./Checkout";
import { confirmarCompra } from "../services/boletas";
import { leerIntento } from "../utils/intentoCompra";

vi.mock("../services/boletas", () => ({ confirmarCompra: vi.fn() }));
const sesion = () => respuestaSesion("CLIENTE", { nombre: "", correo: "cuenta@example.test" });

const mockNavigate = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  Link: ({ children, to, className }) => <a href={to} className={className}>{children}</a>,
}));

describe("Checkout", () => {
  const carritoMock = [
    { id: 1, nombre: "Taladro", precio: 50000, cantidad: 1 },
  ];

  beforeEach(() => {
    mockNavigate.mockClear();
    localStorage.clear();
    sessionStorage.clear();
    confirmarCompra.mockReset();
    confirmarCompra.mockImplementation(async (operacionId) => ({
      estadoHttp: 201, datos: {
        operacionId, estado: "CONFIRMADA",
        boleta: { id: 12, fecha: "2026-12-06", estado: "EMITIDA", neto: 100, iva: 19, total: 119, detalles: [] },
      },
    }));
  });

  it("muestra advertencia y botón de retorno si el carrito está vacío", () => {
    render(<Checkout usuario={sesion()} carrito={[]} alEmitir={() => { }} />);
    expect(screen.getByText("No tienes productos en el carrito.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /volver al catálogo/i })).toBeInTheDocument();
  });

  it("muestra resumen de ítems y total a pagar", () => {
    render(<Checkout usuario={sesion()} carrito={carritoMock} alEmitir={() => { }} />);
    expect(screen.getByText(/Taladro x 1/)).toBeInTheDocument();
    expect(screen.getByText(/Total: \$50\.000/)).toBeInTheDocument();
  });

  it("carga automáticamente los datos del usuario de la sesión vigente", () => {
    render(<Checkout usuario={respuestaSesion("CLIENTE", { nombre: "Carlos", correo: "carlos@duoc.cl" })} carrito={carritoMock} />);
    expect(screen.getByLabelText("Nombre")).toHaveValue("Carlos");
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue("carlos@duoc.cl");
  });

  it("valida campos requeridos obligatorios (nombre, apellido y correo)", async () => {
    const usuario = userEvent.setup();
    render(<Checkout usuario={sesion()} carrito={carritoMock} alEmitir={() => { }} />);

    const inputNombre = screen.getByLabelText("Nombre");
    await usuario.clear(screen.getByLabelText("Correo electrónico"));
    await usuario.clear(inputNombre);
    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));

    expect(screen.getByText("El nombre es obligatorio")).toBeInTheDocument();
    expect(screen.getByText("El apellido es obligatorio")).toBeInTheDocument();
  });

  it("valida formato de correo electrónico exigiendo arroba y punto", async () => {
    const usuario = userEvent.setup();
    render(<Checkout usuario={sesion()} carrito={carritoMock} alEmitir={() => { }} />);

    await usuario.type(screen.getByLabelText("Nombre"), "Kevis");
    await usuario.type(screen.getByLabelText("Apellido"), "González");
    const inputCorreo = screen.getByLabelText("Correo electrónico");
    await usuario.clear(inputCorreo);
    await usuario.type(inputCorreo, "correo-invalido");

    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));
    expect(screen.getByText("Ingresa un correo válido")).toBeInTheDocument();
  });

  it("exige los datos de dirección si la entrega es a domicilio y los campos están vacíos (Línea 47)", async () => {
    const usuario = userEvent.setup();
    render(<Checkout usuario={sesion()} carrito={carritoMock} alEmitir={() => { }} />);

    await usuario.type(screen.getByLabelText("Nombre"), "Kevis");
    await usuario.type(screen.getByLabelText("Apellido"), "González");
    await usuario.clear(screen.getByLabelText("Correo electrónico"));
    await usuario.type(screen.getByLabelText("Correo electrónico"), "kevis@duoc.cl");

    // Vaciar los campos precargados de domicilio
    await usuario.clear(screen.getByLabelText("Calle"));
    await usuario.clear(screen.getByLabelText("Número"));
    await usuario.clear(screen.getByLabelText("Región"));
    await usuario.clear(screen.getByLabelText("Comuna"));

    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));

    expect(screen.getByText("La calle es obligatoria")).toBeInTheDocument();
    expect(screen.getByText("Ingresa el número")).toBeInTheDocument();
    expect(screen.getByText("Ingresa la región")).toBeInTheDocument();
    expect(screen.getByText("Ingresa la comuna")).toBeInTheDocument();
  });

  it("permite escribir en el campo de indicaciones adicionales y procesar con dirección válida (Cubre branch false de línea 47)", async () => {
    const usuario = userEvent.setup();
    const mockExitosa = vi.fn();
    render(<Checkout usuario={sesion()} carrito={carritoMock} alEmitir={mockExitosa} />);

    await usuario.type(screen.getByLabelText("Nombre"), "Carlos");
    await usuario.type(screen.getByLabelText("Apellido"), "López");
    await usuario.clear(screen.getByLabelText("Correo electrónico"));
    await usuario.type(screen.getByLabelText("Correo electrónico"), "carlos@duoc.cl");

    // Mantener o rellenar dirección válida
    const textarea = screen.getByLabelText(/indicaciones adicionales/i);
    await usuario.type(textarea, "Dejar en conserjería");

    await usuario.type(screen.getByLabelText("Calle"), "Calle QA");
    await usuario.type(screen.getByLabelText("Número"), "45");
    await usuario.type(screen.getByLabelText("Comuna"), "La Serena");
    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));

    expect(mockExitosa).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/compra-exitosa?id=12");
  });

  it("oculta campos de dirección y procesa la compra si se selecciona 'Retiro en tienda'", async () => {
    const usuario = userEvent.setup();
    const mockExitosa = vi.fn();
    render(<Checkout usuario={sesion()} carrito={carritoMock} alEmitir={mockExitosa} />);

    await usuario.type(screen.getByLabelText("Nombre"), "Pedro");
    await usuario.type(screen.getByLabelText("Apellido"), "Soto");
    await usuario.clear(screen.getByLabelText("Correo electrónico"));
    await usuario.type(screen.getByLabelText("Correo electrónico"), "pedro@duoc.cl");
    await usuario.selectOptions(screen.getByLabelText("Seleccionar entrega"), "retiro");

    expect(screen.queryByLabelText("Calle")).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));
    expect(mockExitosa).toHaveBeenCalledTimes(1);
  });

  it("completa compra exitosa incluso si no se pasa la función prop onCompraExitosa", async () => {
    const usuario = userEvent.setup();
    render(<Checkout usuario={sesion()} carrito={carritoMock} />);

    await usuario.type(screen.getByLabelText("Nombre"), "Ana");
    await usuario.type(screen.getByLabelText("Apellido"), "Díaz");
    await usuario.clear(screen.getByLabelText("Correo electrónico"));
    await usuario.type(screen.getByLabelText("Correo electrónico"), "ana@duoc.cl");
    await usuario.type(screen.getByLabelText("Calle"), "Calle QA");
    await usuario.type(screen.getByLabelText("Número"), "45");
    await usuario.type(screen.getByLabelText("Comuna"), "La Serena");
    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));

    expect(mockNavigate).toHaveBeenCalledWith("/compra-exitosa?id=12");
  });

  it("redirige a /compra-fallida si se simula un pago rechazado", async () => {
    const usuario = userEvent.setup();
    render(<Checkout usuario={sesion()} carrito={carritoMock} alEmitir={() => { }} />);

    await usuario.type(screen.getByLabelText("Nombre"), "Juan");
    await usuario.type(screen.getByLabelText("Apellido"), "Pérez");
    await usuario.clear(screen.getByLabelText("Correo electrónico"));
    await usuario.type(screen.getByLabelText("Correo electrónico"), "juan@gmail.com");
    await usuario.selectOptions(screen.getByLabelText("Seleccionar entrega"), "retiro");
    await usuario.selectOptions(screen.getByLabelText("Resultado del pago"), "rechazado");
    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));

    expect(mockNavigate).toHaveBeenCalledWith("/compra-fallida", { state: { pagoSimuladoRechazado: true } });
    expect(confirmarCompra).not.toHaveBeenCalled();
    expect(leerIntento(sesion().correo)).toBeNull();
  });
  it("mantiene el UUID ante un conflicto genérico y recupera al volver a montar Checkout", async () => {
    const comprador = userEvent.setup();
    const uuid = crypto.randomUUID();
    const cuenta = sesion();
    localStorage.setItem("ferreteria.compra.pendiente:" + cuenta.correo, uuid);
    confirmarCompra.mockRejectedValueOnce(Object.assign(new Error("Otra compra en curso"), { estado: 409 }));
    const primera = render(<Checkout usuario={cuenta} carrito={[]} />);
    await comprador.click(screen.getByRole("button", { name: /recuperar compra/i }));
    expect(await screen.findByText(/Otra compra en curso/)).toBeInTheDocument();
    expect(leerIntento(cuenta.correo)).toBe(uuid);
    primera.unmount();
    render(<Checkout usuario={cuenta} carrito={[]} />);
    await comprador.click(screen.getByRole("button", { name: /recuperar compra/i }));
    expect(confirmarCompra.mock.calls.map(([id]) => id)).toEqual([uuid, uuid]);
    expect(leerIntento(cuenta.correo)).toBeNull();
  });

  it("limpia el UUID únicamente si el 409 confirma que ese intento fue rechazado", async () => {
    const comprador = userEvent.setup();
    const id = crypto.randomUUID();
    const cuenta = sesion();
    localStorage.setItem("ferreteria.compra.pendiente:" + cuenta.correo, id);
    confirmarCompra.mockRejectedValueOnce(Object.assign(new Error("Stock insuficiente"), {
      estado: 409, datos: { operacionId: id, estado: "RECHAZADA" },
    }));
    render(<Checkout usuario={cuenta} carrito={carritoMock} />);
    await comprador.click(screen.getByRole("button", { name: /recuperar compra/i }));
    expect(await screen.findByText("Stock insuficiente")).toBeInTheDocument();
    expect(leerIntento(cuenta.correo)).toBeNull();
  });

  it("bloquea una comuna fuera de cobertura y omite el crédito para una cuenta deshabilitada", async () => {
    const comprador = userEvent.setup();
    render(<Checkout usuario={respuestaSesion("CLIENTE")} carrito={carritoMock}
      cobertura={["la serena", "coquimbo"]} cuenta={{ habilitada: false }} />);
    await comprador.type(screen.getByLabelText("Apellido"), "Soto");
    await comprador.type(screen.getByLabelText("Calle"), "Calle QA");
    await comprador.type(screen.getByLabelText("Número"), "10");
    await comprador.type(screen.getByLabelText("Comuna"), "Ovalle");
    await comprador.click(screen.getByRole("button", { name: "Finalizar compra" }));
    expect(screen.getByText("Comuna fuera de cobertura de despacho.")).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /cuenta corriente/i })).not.toBeInTheDocument();
    expect(confirmarCompra).not.toHaveBeenCalled();
  });

  it("restaura el despacho y la forma de pago junto al UUID después de un fallo de conexión", async () => {
    const comprador = userEvent.setup();
    const cuenta = respuestaSesion("CLIENTE");
    const props = { usuario: cuenta, carrito: carritoMock, cobertura: ["coquimbo"], cuenta: { habilitada: true } };
    confirmarCompra.mockRejectedValueOnce(new TypeError("Sin conexión"));
    const vista = render(<Checkout {...props} />);
    await comprador.type(screen.getByLabelText("Apellido"), "Soto");
    await comprador.type(screen.getByLabelText("Calle"), "Calle QA");
    await comprador.type(screen.getByLabelText("Número"), "10");
    await comprador.type(screen.getByLabelText("Comuna"), "Coquimbo");
    await comprador.selectOptions(screen.getByLabelText("Resultado del pago"), "credito");
    await comprador.click(screen.getByRole("button", { name: "Finalizar compra" }));
    expect(await screen.findByText(/recupera el mismo intento cuando haya conexión/i)).toBeInTheDocument();
    const uuid = leerIntento(cuenta.correo);
    vista.unmount();
    render(<Checkout {...props} />);
    await comprador.click(screen.getByRole("button", { name: "Recuperar compra" }));
    const entrega = { modalidad: "DESPACHO_A_DOMICILIO", calle: "Calle QA", numero: "10", comuna: "Coquimbo" };
    expect(confirmarCompra.mock.calls).toEqual([
      [uuid, cuenta.token, entrega, "CUENTA_CORRIENTE"],
      [uuid, cuenta.token, entrega, "CUENTA_CORRIENTE"],
    ]);
    expect(leerIntento(cuenta.correo)).toBeNull();
  });
});
