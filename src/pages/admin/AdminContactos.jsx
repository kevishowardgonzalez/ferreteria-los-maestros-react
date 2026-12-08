import { useConsultaCuenta } from "../../hooks/useConsultaCuenta";
import { listarContactos } from "../../services/contacto";
import MenuAdmin from "./MenuAdmin";

export default function AdminContactos() {
  const { datos, cargando, error, recargar } = useConsultaCuenta(listarContactos);
  return <div className="panel-layout d-flex flex-column flex-md-row min-vh-100 bg-light"><MenuAdmin />
    <main className="flex-grow-1 p-4">
      <h1 className="h4">Mensajes de contacto</h1>
      {cargando && <p role="status">Cargando mensajes…</p>}
      {error && <p role="alert">{error} <button type="button" onClick={recargar}>Reintentar</button></p>}
      {datos?.length === 0 && <p>No hay mensajes.</p>}
      {datos?.map((item) => <article className="card p-3 mb-3" key={item.id}>
        <h2 className="h5">{item.asunto}</h2><p>{item.nombre} · {item.correo}</p><p>{item.mensaje}</p>
      </article>)}
    </main>
  </div>;
}
