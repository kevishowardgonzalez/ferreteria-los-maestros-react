// src/pages/admin/FormularioProducto.jsx
import { useState, useEffect } from "react";
import { Button, Form } from "react-bootstrap";

const inicial = { nombre: "", categoriaId: "", precio: "", stock: "", descripcion: "" };

function FormularioProducto({ onGuardar, productoAEditar, onCancelarEdicion, categorias, ocupado }) {
  const [datos, setDatos] = useState(inicial);
  const [errores, setErrores] = useState({});

  // Carga los datos en el formulario si se presiona "Editar"
  useEffect(() => {
    if (productoAEditar) {
      setDatos({ ...productoAEditar, categoriaId: String(productoAEditar.categoriaId ?? ""),
        descripcion: productoAEditar.descripcion ?? "" });
    } else {
      setDatos(inicial);
    }
  }, [productoAEditar]);

  function cambiar(evento) {
    const { name, value } = evento.target;
    setDatos({ ...datos, [name]: value });
  }

  async function enviar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    const nuevosErrores = {};
    const precio = Number(datos.precio);

    if (!datos.nombre.trim()) nuevosErrores.nombre = "Nombre obligatorio";
    else if (datos.nombre.trim().length > 100) nuevosErrores.nombre = "El nombre admite hasta 100 caracteres";
    if (!datos.categoriaId) nuevosErrores.categoria = "Selecciona categoría";
    if (datos.precio === "" || !Number.isFinite(precio) || precio < 0) nuevosErrores.precio = "Ingresa un precio no negativo";
    else if (precio > 999999999999.99 || Number(precio.toFixed(2)) !== precio)
      nuevosErrores.precio = "El precio admite hasta 12 dígitos enteros y 2 decimales";
    if (datos.descripcion.trim().length > 1000) nuevosErrores.descripcion = "La descripción admite hasta 1000 caracteres";
    if (!productoAEditar && (datos.stock === "" || !Number.isInteger(Number(datos.stock)) || Number(datos.stock) < 0 || Number(datos.stock) > 2147483647)) nuevosErrores.stock = "Ingresa un stock entero no negativo";

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const guardado = await onGuardar({
      nombre: datos.nombre.trim(),
      categoriaId: Number(datos.categoriaId),
      precio,
      stock: productoAEditar ? productoAEditar.stock : Number(datos.stock),
      descripcion: datos.descripcion.trim(),
    });

    if (guardado) setDatos(inicial);
  }

  return (
    <Form onSubmit={enviar} noValidate>
      <Form.Group className="mb-3" controlId="formNombre">
        <Form.Label>Nombre del producto</Form.Label>
        <Form.Control
          name="nombre"
          maxLength={100}
          value={datos.nombre}
          onChange={cambiar}
          isInvalid={Boolean(errores.nombre)}
          placeholder="Ej: Taladro Percutor 20V"
        />
        <Form.Control.Feedback type="invalid">
          {errores.nombre}
        </Form.Control.Feedback>
      </Form.Group>

      <Form.Group className="mb-3" controlId="formCategoria">
        <Form.Label>Categoría</Form.Label>
        <Form.Select
          name="categoriaId"
          value={datos.categoriaId}
          onChange={cambiar}
          isInvalid={Boolean(errores.categoria)}
        >
          <option value="">Selecciona categoría</option>
          {productoAEditar?.categoriaId && !categorias.some(({ id }) => id === productoAEditar.categoriaId) && (
            <option value={productoAEditar.categoriaId}>{productoAEditar.categoria} (inactiva o no disponible)</option>
          )}
          {categorias.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
        </Form.Select>
        <Form.Control.Feedback type="invalid">
          {errores.categoria}
        </Form.Control.Feedback>
      </Form.Group>

      <Form.Group className="mb-3" controlId="formPrecio">
        <Form.Label>Precio ($ CLP)</Form.Label>
        <Form.Control
          type="number"
          name="precio"
          step="0.01"
          min="0"
          max="999999999999.99"
          aria-describedby={errores.precio ? "formPrecioError" : undefined}
          value={datos.precio}
          onChange={cambiar}
          isInvalid={Boolean(errores.precio)}
          placeholder="Ej: 59990"
        />
        <Form.Control.Feedback type="invalid" id="formPrecioError" role="alert">
          {errores.precio}
        </Form.Control.Feedback>
      </Form.Group>

      {!productoAEditar && <Form.Group className="mb-3" controlId="formStock">
        <Form.Label>Stock inicial</Form.Label>
        <Form.Control
          type="number"
          name="stock"
          min="0"
          value={datos.stock}
          onChange={cambiar}
          isInvalid={Boolean(errores.stock)}
          placeholder="Ej: 15"
        />
        <Form.Control.Feedback type="invalid">
          {errores.stock}
        </Form.Control.Feedback>
      </Form.Group>}

      <Form.Group className="mb-3" controlId="formDescripcion">
        <Form.Label>Descripción</Form.Label>
        <Form.Control as="textarea" name="descripcion" maxLength={1000} value={datos.descripcion} onChange={cambiar}
          isInvalid={Boolean(errores.descripcion)} aria-describedby={errores.descripcion ? "formDescripcionError" : undefined} />
        <Form.Control.Feedback type="invalid" id="formDescripcionError">{errores.descripcion}</Form.Control.Feedback>
      </Form.Group>
      <div className="d-flex gap-2">
        <Button disabled={ocupado} type="submit" variant="warning" className="fw-bold">
          {productoAEditar ? "Actualizar Producto" : "Guardar Producto"}
        </Button>
        {productoAEditar && (
          <Button disabled={ocupado} type="button" variant="secondary" onClick={onCancelarEdicion}>
            Cancelar
          </Button>
        )}
      </div>
    </Form>
  );
}

export default FormularioProducto;
