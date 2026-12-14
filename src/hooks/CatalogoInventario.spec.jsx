import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useProductos } from "./useProductos";
import { useExistencias, useInventario } from "./useInventario";
import { SesionContext } from "./useSesion";
import { listarProductos } from "../services/productos";
import { listarCategoriasActivas } from "../services/categorias";
import { consultarExistencias, listarInventario } from "../services/inventario";

vi.mock("../services/productos", () => ({ listarProductos: vi.fn() }));
vi.mock("../services/categorias", () => ({ listarCategoriasActivas: vi.fn() }));
vi.mock("../services/inventario", () => ({ consultarExistencias: vi.fn(), listarInventario: vi.fn() }));
afterEach(() => vi.resetAllMocks());

it("no pide catálogo sin token y vuelve a Todas cuando desaparece la categoría seleccionada", async () => {
  const filas = [{ id: 1, categoriaId: 5 }, { id: 2, categoriaId: 6 }];
  listarProductos.mockResolvedValue(filas);
  listarCategoriasActivas.mockResolvedValueOnce([{ id: 5, nombre: "Herramientas" }]).mockResolvedValueOnce([]);
  const rechazar = vi.fn();
  const { result, rerender } = renderHook(({ token }) => useProductos(token, false, rechazar), { initialProps: { token: undefined } });
  expect(listarProductos).not.toHaveBeenCalled();
  rerender({ token: "cliente" });
  await waitFor(() => expect(result.current.categorias).toHaveLength(1));
  act(() => result.current.setCategoria("5"));
  expect(result.current.visibles).toEqual([filas[0]]);
  act(() => result.current.recargar());
  await waitFor(() => expect(result.current.visibles).toEqual(filas));
  expect(result.current.categoria).toBe("Todas");
});

it("separa el error de productos del error de categorías y admite reintentar", async () => {
  const falla = Object.assign(new Error("Catálogo restringido"), { estado: 403 });
  listarProductos.mockRejectedValueOnce(falla).mockResolvedValueOnce([{ id: 2 }]);
  listarCategoriasActivas.mockRejectedValueOnce(new Error("Sin categorías")).mockResolvedValueOnce([]);
  const rechazar = vi.fn();
  const { result } = renderHook(() => useProductos("cliente", false, rechazar));
  await waitFor(() => expect(result.current.error).toBe("Catálogo restringido"));
  expect(result.current.errorCategorias).toBe("Sin categorías");
  expect(rechazar).toHaveBeenCalledExactlyOnceWith(falla, "cliente");
  act(() => result.current.recargar());
  await waitFor(() => expect(result.current.productos).toEqual([{ id: 2 }]));
  expect(result.current.error).toBe("");
  expect(result.current.errorCategorias).toBe("");
});

it("distingue una ficha inexistente de un fallo y carga una nueva revisión", async () => {
  consultarExistencias.mockRejectedValueOnce(Object.assign(new Error("Sin ficha"), { estado: 404 }))
    .mockRejectedValueOnce(Object.assign(new Error("Sin permiso"), { estado: 403 }))
    .mockResolvedValueOnce({ stockActual: 4 });
  const { result, rerender } = renderHook(({ id, revision }) => useExistencias(id, revision),
    { initialProps: { id: null, revision: 0 } });
  expect(consultarExistencias).not.toHaveBeenCalled();
  rerender({ id: 1, revision: 0 });
  await waitFor(() => expect(result.current).toEqual({ estado: "disponible" }));
  rerender({ id: 1, revision: 1 });
  await waitFor(() => expect(result.current.estado).toBe("error"));
  rerender({ id: 1, revision: 2 });
  await waitFor(() => expect(result.current).toEqual({ estado: "disponible", ficha: { stockActual: 4 } }));
});

it("reintenta el inventario de gestión al cambiar la revisión y comunica el 401", async () => {
  const error = Object.assign(new Error("Sesión vencida"), { estado: 401 });
  listarInventario.mockRejectedValueOnce(error).mockResolvedValueOnce([{ productoId: 7, stockActual: 2 }]);
  const valor = { usuario: { rol: "VENDEDOR", token: "vendedor" }, rechazarCredencial: vi.fn() };
  const wrapper = ({ children }) => <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
  const { result, rerender } = renderHook(useInventario, { initialProps: 0, wrapper });
  await waitFor(() => expect(result.current.estado).toBe("error"));
  expect(valor.rechazarCredencial).toHaveBeenCalledExactlyOnceWith(error, "vendedor");
  rerender(1);
  await waitFor(() => expect(result.current).toEqual({ estado: "disponible", fichas: [{ productoId: 7, stockActual: 2 }] }));
});
