import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useCarrito } from "./useCarrito";
import * as api from "../services/carrito";

vi.mock("../services/carrito", () => ({
  listarCarrito: vi.fn(),
  agregarItem: vi.fn(),
  cambiarItem: vi.fn(),
  eliminarItem: vi.fn(),
  vaciarItems: vi.fn(),
}));
afterEach(() => vi.resetAllMocks());

it("muestra solo las filas de la cuenta activa, incluso ante una respuesta anterior tardía", async () => {
  let resolver;
  api.listarCarrito.mockImplementation((token) => token === "cuenta-a"
    ? new Promise((resolve) => { resolver = resolve; })
    : Promise.resolve([{ productoId: 2, productoNombre: "Oficial B", precioUnitario: 800, cantidad: 1 }]));
  const rechazar = vi.fn();
  const { result, rerender } = renderHook(({ token }) =>
    useCarrito({ rol: "CLIENTE", token }, rechazar), { initialProps: { token: "cuenta-a" } });
  rerender({ token: "cuenta-b" });
  expect(result.current.carrito).toEqual([]);
  await waitFor(() => expect(result.current.carrito[0]?.nombre).toBe("Oficial B"));
  await act(async () => resolver([{ productoId: 1, productoNombre: "Privado A", precioUnitario: 300, cantidad: 2 }]));
  expect(result.current.carrito[0].nombre).toBe("Oficial B");
});

it("conserva las filas ante un 403 y permite cambiar, eliminar y vaciar al reintentar", async () => {
  const item = { productoId: 7, productoNombre: "Taladro", precioUnitario: 950, cantidad: 2 };
  const error = Object.assign(new Error("Sin permiso"), { estado: 403 });
  api.listarCarrito.mockResolvedValue([item]);
  api.cambiarItem.mockRejectedValueOnce(error).mockResolvedValueOnce({ ...item, cantidad: 3 });
  api.eliminarItem.mockResolvedValue(undefined);
  api.vaciarItems.mockResolvedValue(undefined);
  const rechazar = vi.fn();
  const { result } = renderHook(() => useCarrito({ rol: "CLIENTE", token: "cliente" }, rechazar));
  await waitFor(() => expect(result.current.cargando).toBe(false));
  await act(async () => result.current.cambiarCantidad(7, 3));
  expect(result.current.error).toBe("Sin permiso");
  expect(result.current.carrito).toEqual([expect.objectContaining({ cantidad: 2 })]);
  expect(rechazar).toHaveBeenCalledExactlyOnceWith(error, "cliente");
  await act(async () => result.current.cambiarCantidad(7, 3));
  expect(result.current.carrito).toEqual([expect.objectContaining({ cantidad: 3 })]);
  expect(result.current.error).toBe("");
  await act(async () => result.current.eliminarDelCarrito(7));
  expect(api.eliminarItem).toHaveBeenCalledExactlyOnceWith(7, "cliente");
  expect(result.current.carrito).toEqual([]);
  act(() => result.current.recargar());
  await waitFor(() => expect(result.current.carrito).toHaveLength(1));
  await act(async () => result.current.vaciarCarrito());
  expect(api.vaciarItems).toHaveBeenCalledExactlyOnceWith("cliente");
  expect(result.current.carrito).toEqual([]);
});

it("usa la respuesta persistida para nombre, cantidad y precio", async () => {
  api.listarCarrito.mockResolvedValue([]);
  api.agregarItem.mockResolvedValue({ productoId: 7, productoNombre: "Nombre API", precioUnitario: 950, cantidad: 2 });
  const rechazar = vi.fn();
  const { result } = renderHook(() => useCarrito({ rol: "CLIENTE", token: "cliente" }, rechazar));
  await waitFor(() => expect(result.current.cargando).toBe(false));
  await act(async () => result.current.agregarAlCarrito({ id: 7, nombre: "Nombre local", precio: 1 }));
  expect(api.agregarItem).toHaveBeenCalledWith(7, "cliente");
  expect(result.current.carrito[0]).toMatchObject({ id: 7, nombre: "Nombre API", precio: 950, cantidad: 2 });
});
