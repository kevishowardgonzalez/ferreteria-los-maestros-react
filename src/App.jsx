// src/App.jsx
import { Routes, Route, Link, Outlet, useMatch } from "react-router-dom";
import { Form, Button } from "react-bootstrap";

// 1. Custom Hooks de lógica desacoplada
import { useProductos } from "./hooks/useProductos";
import { useCarrito } from "./hooks/useCarrito";
import { useSesion } from "./hooks/useSesion";

// 2. Componentes estructurales y de tienda (en ./components/)
import Cabecera from "./components/Cabecera";
import Navegacion from "./components/Navegacion";
import SesionProvider from "./components/SesionProvider";
import RutaProtegida from "./components/RutaProtegida";
import PiePagina from "./components/PiePagina";
import Bienvenida from "./components/Bienvenida";
import Catalogo from "./components/Catalogo";
import Carrito from "./components/Carrito";
import Checkout from "./components/Checkout";
import { useConsultaCuenta } from "./hooks/useConsultaCuenta";
import { consultarCobertura, miCuentaCorriente } from "./services/entregas";
import CompraExitosa from "./components/CompraExitosa";
import CompraFallida from "./components/CompraFallida";
import DetalleProducto from "./components/DetalleProducto";

// 3. Páginas públicas (en ./pages/)
import NoEncontrada from "./pages/NoEncontrada";
import Nosotros from "./pages/Nosotros";
import Blogs from "./pages/Blogs";
import Foro from "./pages/Foro";
import AdminContactos from "./pages/admin/AdminContactos";
import Contacto from "./pages/Contacto";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import DetalleBlog1 from "./pages/DetalleBlog1";
import DetalleBlog2 from "./pages/DetalleBlog2";

// 4. Subsistema administrativo
import HomeAdmin from "./pages/admin/HomeAdmin";
import AdminProductos from "./pages/admin/AdminProductos";
import AdminCategorias from "./pages/admin/AdminCategorias";
import AdminUsuarios from "./pages/admin/AdminUsuarios";
import AdminOrdenes from "./pages/admin/AdminOrdenes";
import AdminReportes from "./pages/admin/AdminReportes";
import AdminPerfil from "./pages/admin/AdminPerfil";

// 5. Subsistema vendedor
import VendedorProductos from "./pages/vendedor/VendedorProductos";
import VendedorOrdenes from "./pages/vendedor/VendedorOrdenes";

// 6. Subsistema cliente
import MisCompras from "./pages/cliente/MisCompras";
import PerfilCliente from "./pages/cliente/PerfilCliente";

// Layout común para la tienda pública (evita repetir cabecera/navbar 15 veces)
function LayoutTienda({ cantidadCarrito }) {
  return (
    <div className="bg-light min-vh-100 d-flex flex-column">
      <Cabecera />
      <Navegacion cantidadCarrito={cantidadCarrito} />
      <div className="flex-grow-1">
        <Outlet />
      </div>
      <PiePagina />
    </div>
  );
}

function CheckoutConOpciones(props) {
  const { datos: cobertura } = useConsultaCuenta(consultarCobertura);
  const { datos: cuenta } = useConsultaCuenta(miCuentaCorriente);
  return <Checkout {...props} cobertura={cobertura ?? []} cuenta={cuenta} />;
}

function RutasApp() {
  const enGestion = useMatch("/admin/productos");
  const { usuario, rechazarCredencial } = useSesion();
  const gestionCatalogo = Boolean(enGestion && usuario?.rol === "ADMIN");
  // Estado y filtros de inventario gestionados por el Hook
  const {
    productos,
    categorias, cargando, error, errorCategorias, recargar, revision,
    categoria,
    setCategoria,
    visibles,
  } = useProductos(usuario?.token, gestionCatalogo, rechazarCredencial);

  // Estado y funciones del carrito gestionados por el Hook
  const {
    carrito,
    cantidadTotalCarrito,
    agregarAlCarrito,
    cambiarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    persistido, cargando: cargandoCarrito, ocupado: ocupadoCarrito, error: errorCarrito, recargar: recargarCarrito,
  } = useCarrito(usuario, rechazarCredencial);

  return (
    <Routes>
      {/* ---------------- 1. RUTAS DE LA TIENDA PÚBLICA ---------------- */}
      <Route element={<LayoutTienda cantidadCarrito={cantidadTotalCarrito} />}>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route element={<RutaProtegida />}>
        {/* Portada */}
        <Route
          path="/"
          element={
            <main className="container py-4 text-center">
              <Bienvenida />
              <div className="mt-4">
                <Button as={Link} to="/productos" variant="warning" size="lg" className="fw-bold">
                  Ver Catálogo Completo de Productos
                </Button>
              </div>
            </main>
          }
        />

        {/* Catálogo con selector de categoría */}
        <Route
          path="/productos"
          element={
            <main className="container py-4">
              <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3 flex-wrap gap-2">
                <div>
                  <h1 className="h3 fw-bold mb-1">Catálogo de Materiales y Herramientas</h1>
                  <p className="text-muted mb-0">Explora nuestro stock para faenas y obras en La Serena.</p>
                </div>
                <div style={{ minWidth: "220px" }}>
                  <Form.Select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    aria-label="Filtrar por categoría"
                  >
                    <option value="Todas">Todas las categorías</option>
                    {categorias.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
                  </Form.Select>
                </div>
              </div>
              {errorCategorias && <p role="alert">{errorCategorias}</p>}
              {errorCarrito && <p role="alert">{errorCarrito}</p>}
              <Catalogo revision={revision} productos={visibles} onAgregar={agregarAlCarrito} cargando={cargando}
                error={error} carritoOcupado={cargandoCarrito || ocupadoCarrito} />
            </main>
          }
        />

        {/* Detalle dinámico de producto */}
        <Route path="/productos/:id" element={<DetalleProducto />} />

        {/* Flujo de compras */}
        <Route
          path="/carrito"
          element={
            <Carrito
              carrito={carrito}
              onCambiarCantidad={cambiarCantidad}
              onEliminar={eliminarDelCarrito}
              onVaciar={vaciarCarrito}
              persistido={persistido}
              recuperarCompra={usuario?.rol === "CLIENTE"}
              cargando={cargandoCarrito}
              ocupado={ocupadoCarrito}
              error={errorCarrito}
              onRecargar={recargarCarrito}
            />
          }
        />
        {/* Páginas informativas e institucionales */}
        <Route path="/nosotros" element={<Nosotros />} />
        <Route path="/blogs" element={<Blogs />} />
        <Route path="/foro" element={<Foro />} />
        <Route path="/blogs/1" element={<DetalleBlog1 />} />
        <Route path="/blogs/2" element={<DetalleBlog2 />} />
        <Route path="/contacto" element={<Contacto />} />
        </Route>

        {/* Vistas de cliente */}
        <Route element={<RutaProtegida rol="CLIENTE" />}>
          <Route path="/checkout" element={<CheckoutConOpciones key={usuario?.token} usuario={usuario}
            carrito={carrito} rechazarCredencial={rechazarCredencial}
            cargando={cargandoCarrito} error={errorCarrito} ocupadoCarrito={ocupadoCarrito}
            alEmitir={() => { recargarCarrito(); recargar(); }} />} />
          <Route path="/compra-exitosa" element={<CompraExitosa />} />
          <Route path="/compra-fallida" element={<CompraFallida />} />
          <Route path="/cliente/compras" element={<MisCompras />} />
          <Route path="/cliente/perfil" element={<PerfilCliente />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NoEncontrada />} />
      </Route>

      {/* ---------------- 2. PANEL ADMINISTRATIVO ---------------- */}
      <Route element={<RutaProtegida rol="ADMIN" />}>
        <Route path="/admin" element={<HomeAdmin />} />
        <Route
          path="/admin/productos"
          element={<AdminProductos revision={revision} productos={productos} categorias={categorias} recargar={recargar} cargando={cargando} errorCarga={error || errorCategorias} />}
        />
        <Route path="/admin/usuarios" element={<AdminUsuarios />} />
        <Route path="/admin/contactos" element={<AdminContactos />} />
        <Route path="/admin/categorias" element={<AdminCategorias alCambiar={recargar} />} />
        <Route path="/admin/ordenes" element={<AdminOrdenes />} />
        <Route path="/admin/reportes" element={<AdminReportes />} />
        <Route path="/admin/perfil" element={<AdminPerfil />} />
      </Route>

      {/* ---------------- 3. PANEL DE VENDEDOR ---------------- */}
      <Route element={<RutaProtegida rol="VENDEDOR" />}>
        <Route path="/vendedor/productos" element={<VendedorProductos revision={revision} productos={productos} cargando={cargando} error={error} />} />
        <Route path="/vendedor/ordenes" element={<VendedorOrdenes />} />
      </Route>

    </Routes>
  );
}

export default function App() {
  return <SesionProvider><RutasApp /></SesionProvider>;
}
