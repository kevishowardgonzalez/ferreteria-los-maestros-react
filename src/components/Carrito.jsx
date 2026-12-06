import { Link } from "react-router-dom";
import { formatearPrecio } from "../utils/precio";
import { calcularTotal } from "../utils/carrito";

function Carrito({ carrito, onCambiarCantidad, onEliminar, onVaciar,
  persistido = false, cargando = false, ocupado = false, error = "", onRecargar, recuperarCompra = false }) {
  const subtotal = (item) => persistido ? BigInt(item.precio) * BigInt(item.cantidad) : item.precio * item.cantidad;
  const total = persistido ? carrito.reduce((suma, item) => suma + subtotal(item), 0n) : calcularTotal(carrito);
  const pesos = (valor) => typeof valor === "bigint"
    ? (valor === 0n ? "Sin costo" : `$${valor.toLocaleString("es-CL")}`) : formatearPrecio(valor);

  if (cargando || (error && carrito.length === 0)) {
    return (
      <main className="container py-5">
        <h1 className="h2">Carrito de compras</h1>
        {cargando ? <p role="status">Cargando carrito...</p> : <>
          <p role="alert">{error}</p>
          <button type="button" className="btn btn-outline-secondary" onClick={onRecargar}>Reintentar</button>
        </>}
      </main>
    );
  }

  if (carrito.length === 0) {
    return (
      <main className="container py-5 text-center">
        <h1 className="h2 mb-4">Carrito de compras</h1>
        <p className="text-muted">Tu carrito está vacío.</p>
        <Link to="/productos" className="btn btn-warning fw-bold">
          Ver todos los productos
        </Link>
        {recuperarCompra && <Link to="/checkout" className="ms-3">Revisar compra pendiente</Link>}
      </main>
    );
  }

  return (
    <main className="container py-5">
      <h1 className="h2 mb-4">Carrito de compras</h1>
      {error && <div>
        <p role="alert">{error}</p>
        {onRecargar && <button type="button" className="btn btn-outline-secondary mb-3" onClick={onRecargar}>
          Actualizar carrito
        </button>}
      </div>}
      {ocupado && <p role="status">Actualizando carrito...</p>}

      <div className="table-responsive">
        <table className="table table-striped align-middle">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Precio</th>
              <th>Cantidad</th>
              <th>Subtotal</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {carrito.map((producto) => (
              <tr key={producto.id}>
                <td>{producto.nombre}</td>
                <td>{formatearPrecio(producto.precio)}</td>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      disabled={ocupado || producto.cantidad <= 1}
                      onClick={() =>
                        onCambiarCantidad(producto.id, producto.cantidad - 1)
                      }
                    >
                      -
                    </button>

                    <span>{producto.cantidad}</span>

                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      disabled={ocupado || (!persistido && producto.cantidad >= producto.stock)}
                      onClick={() =>
                        onCambiarCantidad(producto.id, producto.cantidad + 1)
                      }
                    >
                      +
                    </button>
                  </div>
                </td>

                <td>{pesos(subtotal(producto))}</td>

                <td>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    disabled={ocupado}
                    onClick={() => onEliminar(producto.id)}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="h4 text-end">
        Total: {pesos(total)}
      </p>

      <div className="d-flex justify-content-end gap-2 flex-wrap">
        <button
          type="button"
          className="btn btn-outline-danger"
          disabled={ocupado}
          onClick={onVaciar}
        >
          Vaciar carrito
        </button>

        <Link to="/productos" className="btn btn-outline-secondary">
          Seguir comprando
        </Link>

        {recuperarCompra && <Link to="/checkout" className="btn btn-success">Continuar al checkout</Link>}
        {!persistido && <Link to="/login" className="btn btn-success">Iniciar sesión para comprar</Link>}
      </div>
    </main>
  );
}

export default Carrito;
