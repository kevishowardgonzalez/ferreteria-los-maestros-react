import { respuestaSesion } from "../test/sesion";
// src/components/Checkout.spec.jsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    const cuenta = respuestaSesion("CLIENTE", { nombre: "Carlos", correo: "carlos@duoc.cl" });
    render(<Checkout usuario={cuenta} carrito={carritoMock} alEmitir={mockExitosa} />);

    fireEvent.change(screen.getByLabelText("Apellido"), { target: { value: "López" } });
    fireEvent.change(screen.getByLabelText("Calle"), { target: { value: "Calle QA" } });
    fireEvent.change(screen.getByLabelText("Número"), { target: { value: "45" } });
    fireEvent.change(screen.getByLabelText("Comuna"), { target: { value: "La Serena" } });

    const textarea = screen.getByLabelText(/indicaciones adicionales/i);
    await usuario.type(textarea, "Dejar en conserjería");
    expect(textarea).toHaveValue("Dejar en conserjería");
    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));

    await waitFor(() => expect(mockExitosa).toHaveBeenCalledTimes(1));
    expect(mockNavigate).toHaveBeenCalledWith("/compra-exitosa?id=12");
  });

  it("oculta campos de dirección y procesa la compra si se selecciona 'Retiro en tienda'", async () => {
    const usuario = userEvent.setup();
    const mockExitosa = vi.fn();
    const cuenta = respuestaSesion("CLIENTE", { nombre: "Pedro", correo: "pedro@duoc.cl" });
    render(<Checkout usuario={cuenta} carrito={carritoMock} alEmitir={mockExitosa} />);

    fireEvent.change(screen.getByLabelText("Apellido"), { target: { value: "Soto" } });
    await usuario.selectOptions(screen.getByLabelText("Seleccionar entrega"), "retiro");

    expect(screen.queryByLabelText("Calle")).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: /finalizar compra/i }));
    await waitFor(() => expect(mockExitosa).toHaveBeenCalledTimes(1));
    expect(confirmarCompra).toHaveBeenCalledExactlyOnceWith(
      expect.any(String), cuenta.token, { modalidad: "RETIRO_EN_TIENDA" }, "SIMULADO",
    );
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

  it("mantiene el UUID ante un 202 y ofrece el comprobante si queda limpieza pendiente", async () => {
    const cuenta = sesion();
    const id = crypto.randomUUID();
    const emitir = vi.fn();
    localStorage.setItem("ferreteria.compra.pendiente:" + cuenta.correo, id);
    confirmarCompra.mockResolvedValueOnce({ estadoHttp: 202, datos: {
      operacionId: id, estado: "RECUPERACION_PENDIENTE", mensaje: "La compra sigue en revisión.",
    } }).mockResolvedValueOnce({ estadoHttp: 200, datos: {
      operacionId: id, estado: "LIMPIEZA_PENDIENTE", mensaje: "Tu boleta ya está emitida.",
      boleta: { id: 12, fecha: "2026-12-06", estado: "EMITIDA", neto: 100, iva: 19, total: 119, detalles: [] },
    } });
    render(<Checkout usuario={cuenta} carrito={[]} alEmitir={emitir} />);
    const recuperar = screen.getByRole("button", { name: "Recuperar compra" });
    await userEvent.click(recuperar);
    expect(await screen.findByText("La compra sigue en revisión.")).toBeInTheDocument();
    expect(emitir).not.toHaveBeenCalled();
    expect(leerIntento(cuenta.correo)).toBe(id);
    await userEvent.click(recuperar);
    expect(await screen.findByRole("link", { name: "Ver comprobante" })).toHaveAttribute("href", "/compra-exitosa?id=12");
    expect(emitir).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(leerIntento(cuenta.correo)).toBe(id);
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

  it("sugiere solo las comunas recibidas y permite despacho a una comuna autorizada", async () => {
    const cuenta = respuestaSesion("CLIENTE");
    render(<Checkout usuario={cuenta} carrito={carritoMock} cobertura={["coquimbo", "la serena"]} />);
    const comuna = screen.getByLabelText("Comuna");
    const sugerencias = document.getElementById(comuna.getAttribute("list"));
    expect([...sugerencias.options].map(({ value }) => value)).toEqual(["coquimbo", "la serena"]);
    expect(comuna).toHaveAttribute("autocomplete", "shipping address-level2");
    fireEvent.change(screen.getByLabelText("Apellido"), { target: { value: "Soto" } });
    fireEvent.change(screen.getByLabelText("Calle"), { target: { value: "A".repeat(160) } });
    fireEvent.change(screen.getByLabelText("Número"), { target: { value: "1".repeat(24) } });
    fireEvent.change(comuna, { target: { value: "La Serena" } });
    await userEvent.click(screen.getByRole("button", { name: "Finalizar compra" }));
    await waitFor(() => expect(confirmarCompra).toHaveBeenCalledExactlyOnceWith(expect.any(String), cuenta.token,
      { modalidad: "DESPACHO_A_DOMICILIO", calle: "A".repeat(160), numero: "1".repeat(24), comuna: "La Serena" }, "SIMULADO"));
  });

  it.each([
    ["Calle", "A".repeat(161), ["la serena"], "La calle admite hasta 160 caracteres"],
    ["Número", "1".repeat(25), ["la serena"], "El número admite hasta 24 caracteres"],
    ["Comuna", "A".repeat(101), ["la serena"], "La comuna admite hasta 100 caracteres"],
    [null, null, [], "El despacho no está disponible. Puedes seleccionar retiro en tienda."],
  ])("impide enviar un despacho inválido (%s)", async (campo, valor, cobertura, mensaje) => {
    render(<Checkout usuario={respuestaSesion("CLIENTE")} carrito={carritoMock} cobertura={cobertura} />);
    for (const [etiqueta, dato] of Object.entries({ Apellido: "Soto", Calle: "Calle Uno", Número: "15", Comuna: "La Serena" })) {
      fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: campo === etiqueta ? valor : dato } });
    }
    if (!cobertura.length) expect(screen.getByLabelText("Comuna")).not.toHaveAttribute("list");
    await userEvent.click(screen.getByRole("button", { name: "Finalizar compra" }));
    expect(screen.getByLabelText(campo ?? "Comuna")).toHaveAccessibleDescription(mensaje);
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
