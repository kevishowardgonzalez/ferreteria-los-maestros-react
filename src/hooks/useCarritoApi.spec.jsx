import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useCarrito } from "./useCarrito";
import * as api from "../services/carrito";

vi.mock("../services/carrito", () => ({
  listarCarrito: vi.fn(),
  agregarItem: vi.fn(),
  cambiarItem: vi.fn(),
  eliminarItem: vi.fn(),
  vaciarItems: vi.fn(),
}));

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
