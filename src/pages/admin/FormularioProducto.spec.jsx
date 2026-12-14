import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import FormularioProducto from "./FormularioProducto";

function llenar(guardar, datos, ocupado = false) {
  render(<FormularioProducto categorias={[{ id: 1, nombre: "Herramientas" }]} onGuardar={guardar} ocupado={ocupado} />);
  const valores = { "Nombre del producto": "Taladro", Categoría: "1", "Precio ($ CLP)": "200.12", "Stock inicial": "2", ...datos };
  for (const [campo, value] of Object.entries(valores)) fireEvent.change(screen.getByLabelText(campo), { target: { value } });
  fireEvent.submit(screen.getByRole("button", { name: "Guardar Producto" }).closest("form"));
}

it.each(["1.001", "1000000000000"])("no guarda un precio fuera de precisión: %s", (precio) => {
  const guardar = vi.fn();
  llenar(guardar, { "Precio ($ CLP)": precio });
  expect(screen.getByLabelText("Precio ($ CLP)")).toHaveAccessibleDescription(/12 dígitos enteros y 2 decimales/);
  expect(guardar).not.toHaveBeenCalled();
});

it("no guarda texto que excede los límites", () => {
  const guardar = vi.fn();
  llenar(guardar, { "Nombre del producto": "X".repeat(101), Descripción: "Y".repeat(1001) });
  expect(screen.getByText(/nombre admite hasta 100/)).toBeInTheDocument();
  expect(screen.getByLabelText("Descripción")).toHaveAccessibleDescription(/1000 caracteres/);
  expect(guardar).not.toHaveBeenCalled();
});

it("envía el límite permitido de precio", () => {
  const guardar = vi.fn().mockResolvedValue(false);
  llenar(guardar, { "Precio ($ CLP)": "999999999999.99" });
  expect(guardar).toHaveBeenCalledExactlyOnceWith({
    nombre: "Taladro", categoriaId: 1, precio: 999999999999.99, stock: 2, descripcion: "",
  });
});

it("bloquea el reenvío de un formulario ocupado", () => {
  const guardar = vi.fn();
  llenar(guardar, {}, true);
  expect(guardar).not.toHaveBeenCalled();
});
