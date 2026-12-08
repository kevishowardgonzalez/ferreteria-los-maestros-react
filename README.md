# 🔨 Ferretería Los Maestros — Tienda Online y Panel de Gestión

Proyecto académico desarrollado para la asignatura **Desarrollo FullStack II (DSY1104)** de Duoc UC.

---

## 👥 Integrantes del Equipo

* **Kevis González**
* **Yerickson Rodríguez**
* **Javier Cruz**

---

## 📖 Descripción del Proyecto

Plataforma web integral para **Ferretería Los Maestros**, empresa familiar de La Serena con más de 22 años de experiencia en la comercialización de materiales de construcción, herramientas y ferretería general.

El sistema implementa:

* **Tienda con sesión:** Catálogo de productos, fichas, carrito persistido mediante la API, blogs técnicos y formularios con accesibilidad.
* **Módulo administrativo (`admin/`):** Dashboard con métricas de stock crítico, mantenedores de inventario y control de acceso según roles: Administrador, Vendedor y Cliente.
* **Validaciones JavaScript:** Algoritmo Módulo 11 para validación de RUN chileno, dominios autorizados (`@duoc.cl`, `@profesor.duoc.cl`, `@gmail.com`) y selects dinámicos dependientes de Región y Comuna.
* **Frontend:** Aplicación desarrollada utilizando **React** y **Vite**, con componentes reutilizables y una estructura organizada para facilitar el mantenimiento y crecimiento del proyecto.

---

## 🛠️ Tecnologías Utilizadas

* **React**
* **Vite**
* **JavaScript**
* **HTML5**
* **CSS3**
* **LocalStorage**
* **Git**
* **GitHub**
* **Visual Studio Code**

---

## 📁 Estructura del Proyecto

```text
Ferreteria-Los-Maestros-React/
│
├── public/
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── App.jsx
│   └── main.jsx
│
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## 🚀 Instalación y Ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/kevishowardgonzalez/ferreteria-los-maestros-react.git
```

### 2. Ingresar al proyecto

```bash
cd ferreteria-los-maestros-react
```

### 3. Instalar las dependencias

Usa Node.js 24 y npm 11. El proyecto utiliza React 19, Vite 8 y Vitest 4.

```bash
npm ci
```

Usa `.env.example` como referencia para configurar las URL base en `.env.local`.
Los valores `VITE_` son públicos y contienen únicamente direcciones, sin
credenciales ni rutas de endpoints. Autoriza el origen de Vite mediante
`APP_CORS_ALLOWED_ORIGIN` en los servicios Spring.

### 4. Iniciar el servidor de desarrollo

```bash
npm run dev
```

### 5. Abrir el proyecto

Vite mostrará en la consola una dirección similar a:

```text
http://localhost:5173/
```

Abrir esa dirección en el navegador para visualizar la aplicación.

---

## 📦 Scripts Disponibles

### Iniciar el servidor de desarrollo

```bash
npm run dev
```

### Generar versión para producción

```bash
npm run build
```

### Previsualizar la versión de producción

```bash
npm run preview
```

### Pruebas y lint

```bash
npm run test:run -- --maxWorkers=2
npx --no-install oxlint
```

---

## 🔐 Roles del Sistema

El sistema contempla los siguientes roles:

* **Administrador:** Gestiona productos, categorías y fichas de Inventario. Registra movimientos y consulta el historial.
* **Vendedor:** Consulta el catálogo y el listado de Inventario. Las escrituras y el historial de movimientos son exclusivos de ADMIN.
* **Cliente:** Acceso a la tienda, productos y carrito de compras.

### Catálogo, seguridad e Inventario

Inicia Auth (8081), Categorías (8084), Productos (8085) e Inventario (8086)
para usar el catálogo y el panel. Los demás puertos son Usuarios 8082,
Roles 8083, Boletas 8087, Carrito 8088, Contacto 8089 y Foro 8090.
Cada servicio usa su propio esquema MySQL. Configura `JWT_SECRET` y
`JWT_ISSUER` en el backend y `PRODUCTOS_API_URL` en Inventario.
El [README del backend y su guía de SKU](https://github.com/kevishowardgonzalez/ferreteria-backend#10-instalación-y-ejecución)
detallan los permisos de la API y la actualización de bases existentes.

React usa `src/config/api.js` y `src/services/clienteHttp.js` para la comunicación
REST. `src/services/inventario.js` consulta el saldo con JWT en
`/api/v1/inventario/producto/{id}`.
Al dar de alta un producto, el panel crea el registro en Productos y luego la
ficha en Inventario. Si solo se completa el primer paso, el panel permite
recuperar la ficha pendiente.

La tienda usa `InventarioItem.stockActual` como disponibilidad oficial.
`Producto.stock` es un atributo legado. En el backend, el equipo autorizó
como técnicas adicionales el bloqueo pesimista de movimientos y la consulta
HTTP a Productos al registrar una ficha.

El backend aplica los permisos incluso si se modifica el rol local. El JWT
de una sesión cerrada sigue vigente hasta su expiración. El carrito conserva
cantidades en almacenamiento local. La siguiente etapa conectará carrito,
compras y boletas y revalidará existencias al confirmar la venta.

## Despliegue en AWS

La aplicación Ferretería Los Maestros se desplegó en
Amazon EC2 utilizando Ubuntu y Nginx.

### Tecnologías
- React + Vite
- AWS EC2
- Ubuntu Server
- Nginx
- SSH y SCP

### Pasos principales
1. Ejecutar `npm run build`.
2. Crear una instancia EC2 con Ubuntu.
3. Configurar los puertos SSH (22) y HTTP (80).
4. Instalar Nginx en Ubuntu.
5. Copiar la carpeta `dist` al servidor.
6. Publicar los archivos en `/var/www/ferreteria-los-maestros`.
7. Activar la configuración de `deploy/nginx.conf`.
8. Verificar el sitio y las rutas de React Router.

### Verificación
- Build de producción exitoso.
- Sitio publicado mediante AWS EC2 y Nginx.
- Pruebas unitarias: 36 aprobadas.

Nota: La dirección IP pública puede cambiar al reiniciar EC2.


---

## 👨‍💻 Proyecto Académico

**Asignatura:** Desarrollo FullStack II
**Código:** DSY1104
**Institución:** Duoc UC

**Proyecto:** Ferretería Los Maestros


## Demostración de compra y boletas

Ejecuta Auth, Productos, Categorías, Inventario, Carrito y Boletas con MySQL y
la configuración de comunicación interna del backend. En React, define
`VITE_BOLETAS_API_URL` si la API no está en el puerto local 8087 y configura
las otras URL según el entorno. Las credenciales internas se configuran en
Spring, fuera del navegador.

1. Inicia sesión como CLIENTE, añade un producto vigente y revisa el carrito
   autenticado. El carrito de visitante se mantiene separado.
2. En Checkout, completa el formulario y elige el resultado del pago simulado.
   La entrega también es simulada. React envía exclusivamente el UUID a
   `POST /api/v1/boletas`. Los importes del carrito son referenciales.
3. Abre el comprobante y recarga la página. React consulta
   `GET /api/v1/boletas/mis-boletas` y muestra los importes y el detalle
   históricos que devuelve el servidor. Revisa el saldo y las líneas restantes.
4. Simula un rechazo de pago y comprueba que el carrito se conserve. Para
   probar una interrupción después del envío, recupera el mismo intento desde
   Checkout, incluso después de recargar o iniciar sesión nuevamente.
5. Con ADMIN o VENDEDOR, entra en Órdenes y boletas, abre el detalle y
   confirma la anulación. La tabla se recarga desde la API. La boleta queda
   visible en el historial con estado ANULADA.

El UUID se guarda antes de la primera solicitud, en una clave local separada
por cuenta. El navegador necesita `crypto.randomUUID()`, disponible en
localhost y en un contexto seguro HTTPS. El futuro despliegue en AWS debe
servir React por HTTPS. Si el navegador carece de esta función, Checkout muestra un
mensaje y no envía la compra. Cerrar sesión conserva el UUID pendiente.
Una respuesta 202, un conflicto sin rechazo confirmado o una desconexión
requieren recuperar el mismo UUID. Cuando ya existe boleta y queda pendiente
limpiar el carrito, Checkout permite abrir el comprobante y recuperar la
limpieza. Cambiar de dispositivo, origen o borrar el almacenamiento puede
impedir recuperar el UUID desde esa instancia de React.

En gestión, `GET /api/v1/boletas`, `GET /api/v1/boletas/{id}` y
`PUT /api/v1/boletas/{id}/anular` siguen los permisos del backend.
Se conserva la discrepancia documentada entre Forma E y AGENTS.md sobre
la anulación por VENDEDOR. La boleta es un comprobante académico.

## Cuentas, comunidad e indicadores

El panel de usuarios utiliza `/api/v1/usuarios` con JWT de ADMIN. El alta
recibe `run`, `nombre`, `apellido`, `correo`, `password` y `rol`.
La edición envía nombre, apellido, rol y estado. La baja desactiva la cuenta.
El buscador filtra el listado autorizado por nombre, correo, RUN o rol.
El perfil propio usa `GET` y `PUT /api/v1/usuarios/me`. El PUT envía solo
nombre y apellido. El correo se mantiene como identidad de compras y carrito.

Contacto usa `POST /api/contactos` con nombre, correo, asunto y mensaje.
El panel ADMIN consulta los mensajes mediante GET. Foro lee
`GET /api/v1/foro` y permite a las cuentas autenticadas publicar y comentar.
ADMIN conserva la moderación por eliminación. Los blogs informativos
continúan disponibles como contenido editorial.

El dashboard consume Productos, Categorías, Usuarios, Inventario y Boletas.
El reporte abarca todo el historial disponible y suma solo boletas EMITIDA.
Las anulaciones definitivas y pendientes se cuentan por separado. Cada tarjeta
diferencia una API indisponible de un resultado vacío.

Para la defensa, crea una cuenta desde el panel ADMIN, edita como titular y
verifica que un vendedor no acceda al mantenedor. Envía un mensaje, revísalo
desde Contactos, publica en el foro y verifica la moderación. En Reportes,
compara los ingresos antes y después de anular una venta existente.

## Despacho de demostración y cuenta corriente

El checkout consulta a Boletas para conocer la cobertura y la habilitación de
cuenta corriente. La compra conserva su UUID, forma de pago y dirección
durante la recuperación. Mis Compras muestra los pedidos y el saldo propio.
El panel de ventas permite gestionar los estados logísticos compatibles.

`VITE_MAPA_PUNTO_REFERENCIAL` admite latitud y longitud separadas por coma.
Para la demostración se puede configurar `-29.9078,-71.2542` como ubicación
referencial dentro de La Serena. Las comunas configuradas en backend se
muestran junto al mapa interactivo Leaflet con atribución a OpenStreetMap.
Las teselas requieren acceso a Internet. La selección de comuna se valida
también en backend. La compra se identifica por su UUID. El generador del
navegador requiere localhost o HTTPS.

La cobertura académica se presenta con marcadores de referencia, leyenda y
una lista de comunas. El mapa no delimita polígonos comunales. El punto de la
ferretería es referencial y las pantallas de compra simulan pago y despacho.

Los mensajes de acceso de la API llegan como JSON. El backend puede bloquear
la anulación de un pedido entregado o de una venta con abonos. El panel
muestra la explicación devuelta por el servicio.

El catálogo, Contacto y Foro requieren sesión. Foro muestra el nombre
oficial validado por Auth. VENDEDOR puede registrar entradas y salidas con
motivo, mientras los ajustes siguen en el panel de ADMIN.
