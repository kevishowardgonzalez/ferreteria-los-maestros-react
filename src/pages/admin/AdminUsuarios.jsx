import { useState } from "react";
import { useSesion } from "../../hooks/useSesion";
import { useConsultaCuenta } from "../../hooks/useConsultaCuenta";
import { listarUsuarios, crearUsuario, editarUsuario, desactivarUsuario } from "../../services/usuarios";
import FormularioUsuario from "./FormularioUsuario";
import MenuAdmin from "./MenuAdmin";

export default function AdminUsuarios() {
  const { usuario } = useSesion();
  return <div className="panel-layout d-flex flex-column flex-md-row min-vh-100 bg-light"><MenuAdmin /><Mantenedor key={usuario?.token} /></div>;
}

function Mantenedor() {
  const { usuario, rechazarCredencial } = useSesion();
  const consulta = useConsultaCuenta(listarUsuarios);
  const [buscar, setBuscar] = useState("");
  const [edicion, setEdicion] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null);
  const filas = (consulta.datos ?? []).filter((u) =>
    [u.nombre, u.apellido, u.correo, u.run, u.rol].some((s) => s?.toLowerCase().includes(buscar.trim().toLowerCase())));

  async function ejecutar(accion, mensaje) {
    if (ocupado) return;
    setOcupado(true);
    setAviso(null);
    try {
      await accion();
      setAviso({ texto: mensaje });
      setEdicion(null);
      consulta.recargar();
    } catch (error) {
      rechazarCredencial(error, usuario.token);
      setAviso({ texto: error.message, error: true });
    } finally {
      setOcupado(false);
    }
  }

  return <main className="flex-grow-1 overflow-auto p-4">
    <h1 className="h4">Administración de usuarios</h1>
    <label htmlFor="buscarUsuario">Buscar usuarios</label>
    <input id="buscarUsuario" type="search" className="form-control mb-3" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
    <button className="btn btn-warning mb-3" type="button" disabled={ocupado} onClick={() => setEdicion({})}>Crear usuario</button>
    {aviso && <p role={aviso.error ? "alert" : "status"}>{aviso.texto}</p>}
    {edicion && <FormularioUsuario key={edicion.id ?? "nuevo"} cuenta={edicion} ocupado={ocupado}
      cancelar={() => setEdicion(null)} guardar={(datos) => ejecutar(
        () => edicion.id ? editarUsuario(edicion.id, datos, usuario.token) : crearUsuario(datos, usuario.token),
        edicion.id ? "Usuario actualizado." : "Usuario creado.")} />}
    {consulta.cargando && <p role="status">Cargando usuarios…</p>}
    {consulta.error && <p role="alert">{consulta.error} <button type="button" onClick={consulta.recargar}>Reintentar</button></p>}
    {consulta.datos && (filas.length ? <div className="table-responsive"><table className="table">
      <thead><tr><th>Nombre</th><th>RUN</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
      <tbody>{filas.map((u) => <tr key={u.id}>
        <td>{u.nombre} {u.apellido}</td><td>{u.run}</td><td>{u.correo}</td><td>{u.rol}</td><td>{u.activo ? "Activo" : "Inactivo"}</td>
        <td><button className="btn btn-outline-primary me-2" disabled={ocupado} onClick={() => setEdicion(u)}>Editar</button>
          {u.activo && <button className="btn btn-outline-danger" disabled={ocupado} onClick={() => {
            if (window.confirm("¿Desactivar esta cuenta?")) void ejecutar(() => desactivarUsuario(u.id, usuario.token), "Usuario desactivado.");
          }}>Desactivar</button>}
        </td>
      </tr>)}</tbody>
    </table></div> : <p>No hay usuarios que coincidan.</p>)}
  </main>;
}
