// src/components/Checkout.jsx
import MapaCobertura from "./MapaCobertura";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Form, Button, Row, Col } from "react-bootstrap";
import { formatearPrecio } from "../utils/precio";
import { useCompra } from "../hooks/useCompra";
import { sesionVigente } from "../utils/sesion";
import { calcularTotal } from "../utils/carrito";

function Checkout({ carrito, usuario, rechazarCredencial, alEmitir, cargando, error, ocupadoCarrito, cobertura, cuenta }) {
  const navigate = useNavigate();
  const { resultado, ocupado, procesar } = useCompra(usuario, rechazarCredencial, alEmitir,
    (id) => navigate("/compra-exitosa?id=" + id));

  const [datos, setDatos] = useState({
    nombre: usuario?.nombre || "",
    apellido: "",
    correo: usuario?.correo || "",
    calle: "",
    numero: "",
    region: "Coquimbo",
    comuna: "",
    indicaciones: "",
    entrega: "domicilio",
    pago: "aprobado"
  });

  const [errores, setErrores] = useState({});
  const total = calcularTotal(carrito);

  function cambiar(evento) {
    const { name, value } = evento.target;
    setDatos({
      ...datos,
      [name]: value
    });
  }

  function enviar(evento) {
    evento.preventDefault();
    if (!sesionVigente(usuario) || usuario.rol !== "CLIENTE" || ocupadoCarrito || cargando
        || error || carrito.length === 0 || resultado.id || ocupado) return;
    const nuevosErrores = {};

    if (!datos.nombre.trim()) nuevosErrores.nombre = "El nombre es obligatorio";
    if (!datos.apellido.trim()) nuevosErrores.apellido = "El apellido es obligatorio";
    if (!datos.correo.includes("@") || !datos.correo.includes(".")) {
      nuevosErrores.correo = "Ingresa un correo válido";
    }

    if (datos.entrega === "domicilio") {
      if (!datos.calle.trim()) nuevosErrores.calle = "La calle es obligatoria";
      else if (datos.calle.trim().length > 160) nuevosErrores.calle = "La calle admite hasta 160 caracteres";
      if (!datos.numero.trim()) nuevosErrores.numero = "Ingresa el número";
      else if (datos.numero.trim().length > 24) nuevosErrores.numero = "El número admite hasta 24 caracteres";
      if (!datos.region.trim()) nuevosErrores.region = "Ingresa la región";
      const comuna = datos.comuna.trim();
      if (!comuna) nuevosErrores.comuna = "Ingresa la comuna";
      else if (comuna.length > 100) nuevosErrores.comuna = "La comuna admite hasta 100 caracteres";
      else if (cobertura?.length === 0) nuevosErrores.comuna = "El despacho no está disponible. Puedes seleccionar retiro en tienda.";
      else if (cobertura && !cobertura.includes(comuna.toLowerCase())) {
        nuevosErrores.comuna = "Comuna fuera de cobertura de despacho.";
      }
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    if (datos.pago === "rechazado") {
      navigate("/compra-fallida", { state: { pagoSimuladoRechazado: true } });
      return;
    }
    const entrega = datos.entrega === "domicilio"
      ? { modalidad: "DESPACHO_A_DOMICILIO", calle: datos.calle.trim(),
        numero: datos.numero.trim(), comuna: datos.comuna.trim() }
      : { modalidad: "RETIRO_EN_TIENDA" };
    void procesar(entrega, datos.pago === "credito" ? "CUENTA_CORRIENTE" : "SIMULADO");
  }

  if (resultado.id) {
    return (
      <main className="container py-5">
        <h1 className="h2">Finalizar compra</h1>
        <p role="status">{ocupado ? "Procesando compra..." : resultado.mensaje || "Tienes un intento pendiente."}</p>
        {resultado.boleta && <p>
          Boleta emitida. <Link to={"/compra-exitosa?id=" + resultado.boleta}>Ver comprobante</Link>
        </p>}
        <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => procesar()}>
          Recuperar compra
        </button>
      </main>
    );
  }

  if (cargando || error) return <main className="container py-5">
    <h1 className="h2">Finalizar compra</h1>
    {cargando ? <p role="status">Cargando carrito...</p> : <p role="alert">{error}</p>}
    <Link to="/carrito">Volver al carrito</Link>
  </main>;

  if (carrito.length === 0) {
    return (
      <main className="container py-5 text-center">
        <h1 className="h2">Finalizar compra</h1>
        {resultado.mensaje && <p role="alert">{resultado.mensaje}</p>}
        <p className="text-muted">No tienes productos en el carrito.</p>
        <Link to="/productos" className="btn btn-warning fw-bold">
          Volver al catálogo
        </Link>
      </main>
    );
  }

  return (
    <main className="container py-5">
      <h1 className="h2 mb-4">Finalizar compra</h1>

      <p className="alert alert-info">
        Proyecto académico: se registra la entrega y el pago es simulado.
      </p>

      {resultado.mensaje && <p role="alert">{resultado.mensaje}</p>}
      <Row className="g-4">
        <Col xs={12} lg={7}>
          <Form onSubmit={enviar} noValidate>
            <h2 className="h4 mb-3">Información del cliente</h2>

            <Form.Group className="mb-3" controlId="nombre">
              <Form.Label>Nombre</Form.Label>
              <Form.Control
                name="nombre"
                autoComplete="given-name"
                required
                aria-describedby={errores.nombre ? "checkout-error-nombre" : undefined}
                value={datos.nombre}
                onChange={cambiar}
                isInvalid={Boolean(errores.nombre)}
              />
              <Form.Control.Feedback type="invalid" id="checkout-error-nombre">
                {errores.nombre}
              </Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-3" controlId="apellido">
              <Form.Label>Apellido</Form.Label>
              <Form.Control
                name="apellido"
                autoComplete="family-name"
                required
                aria-describedby={errores.apellido ? "checkout-error-apellido" : undefined}
                value={datos.apellido}
                onChange={cambiar}
                isInvalid={Boolean(errores.apellido)}
              />
              <Form.Control.Feedback type="invalid" id="checkout-error-apellido">
                {errores.apellido}
              </Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-3" controlId="correo">
              <Form.Label>Correo electrónico</Form.Label>
              <Form.Control
                type="email"
                name="correo"
                autoComplete="email"
                required
                aria-describedby={errores.correo ? "checkout-error-correo" : undefined}
                value={datos.correo}
                onChange={cambiar}
                isInvalid={Boolean(errores.correo)}
              />
              <Form.Control.Feedback type="invalid" id="checkout-error-correo">
                {errores.correo}
              </Form.Control.Feedback>
            </Form.Group>

            <h2 className="h4 mt-4">Método de entrega</h2>
            <Form.Group className="mb-3" controlId="entrega">
              <Form.Label>Seleccionar entrega</Form.Label>
              <Form.Select name="entrega" value={datos.entrega} onChange={cambiar}>
                <option value="domicilio">Despacho a domicilio</option>
                <option value="retiro">Retiro en tienda</option>
              </Form.Select>
            </Form.Group>

            {datos.entrega === "domicilio" && (
              <>
                <h2 className="h4 mt-4">Dirección de entrega</h2>
                {cobertura && <MapaCobertura comunas={cobertura} />}
                <Row>
                  <Col md={8}>
                    <Form.Group className="mb-3" controlId="calle">
                      <Form.Label>Calle</Form.Label>
                      <Form.Control
                        name="calle"
                        autoComplete="shipping address-line1"
                        required
                        maxLength={160}
                        aria-describedby={errores.calle ? "checkout-error-calle" : undefined}
                        value={datos.calle}
                        onChange={cambiar}
                        isInvalid={Boolean(errores.calle)}
                      />
                      <Form.Control.Feedback type="invalid" id="checkout-error-calle">
                        {errores.calle}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={4}>
                    <Form.Group className="mb-3" controlId="numero">
                      <Form.Label>Número</Form.Label>
                      <Form.Control
                        name="numero"
                        required
                        maxLength={24}
                        aria-describedby={errores.numero ? "checkout-error-numero" : undefined}
                        value={datos.numero}
                        onChange={cambiar}
                        isInvalid={Boolean(errores.numero)}
                      />
                      <Form.Control.Feedback type="invalid" id="checkout-error-numero">
                        {errores.numero}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>

                <Form.Group className="mb-3" controlId="region">
                  <Form.Label>Región</Form.Label>
                  <Form.Control
                    name="region"
                        autoComplete="shipping address-level1"
                        required
                        aria-describedby={errores.region ? "checkout-error-region" : undefined}
                    value={datos.region}
                    onChange={cambiar}
                    isInvalid={Boolean(errores.region)}
                  />
                      <Form.Control.Feedback type="invalid" id="checkout-error-region">
                    {errores.region}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-3" controlId="comuna">
                  <Form.Label>Comuna</Form.Label>
                  <Form.Control
                    name="comuna"
                        autoComplete="shipping address-level2"
                        required
                        maxLength={100}
                        list={cobertura?.length ? "checkout-comunas" : undefined}
                        aria-describedby={errores.comuna ? "checkout-error-comuna" : undefined}
                    value={datos.comuna}
                    onChange={cambiar}
                    isInvalid={Boolean(errores.comuna)}
                  />
                      {cobertura?.length > 0 && <datalist id="checkout-comunas">
                        {cobertura.map((comuna) => <option key={comuna} value={comuna} />)}
                      </datalist>}
                      <Form.Control.Feedback type="invalid" id="checkout-error-comuna" role="alert">
                    {errores.comuna}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-3" controlId="indicaciones">
                  <Form.Label>Indicaciones adicionales (opcional)</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    name="indicaciones"
                    value={datos.indicaciones}
                    onChange={cambiar}
                  />
                </Form.Group>
              </>
            )}

            <h2 className="h4 mt-4">Simulación de pago</h2>
            <Form.Group className="mb-3" controlId="pago">
              <Form.Label>Resultado del pago</Form.Label>
              <Form.Select name="pago" value={datos.pago} onChange={cambiar}>
                <option value="aprobado">Simular pago aprobado</option>
                <option value="rechazado">Simular pago rechazado</option>
                {cuenta?.habilitada && <option value="credito">Cuenta corriente · pago pendiente a fin de mes</option>}
              </Form.Select>
            </Form.Group>

            <Button type="submit" disabled={ocupado || ocupadoCarrito} variant="success" className="w-100 fw-bold py-2">
              Finalizar compra
            </Button>
          </Form>
        </Col>

        <Col xs={12} lg={5}>
          <div className="card shadow-sm">
            <div className="card-body">
              <h2 className="h4">Resumen del carrito</h2>
              {carrito.map((producto) => (
                <p key={producto.id} className="mb-1">
                  {producto.nombre} x {producto.cantidad} - {formatearPrecio(producto.precio * producto.cantidad)}
                </p>
              ))}
              <hr />
              <h3 className="h5">Total: {formatearPrecio(total)}</h3>
              <Link to="/carrito" className="btn btn-link px-0">← Volver al carrito</Link>
            </div>
          </div>
        </Col>
      </Row>
    </main>
  );
}

export default Checkout;
