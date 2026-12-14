import { obtenerSesion } from "../utils/persistencia";
import { useState } from "react";
import { useSesion } from "../hooks/useSesion";
import { useConsultaCuenta } from "../hooks/useConsultaCuenta";
import { consultarPerfil, editarPerfil } from "../services/usuarios";

export default function PerfilApi() {
  const consulta = useConsultaCuenta(consultarPerfil);
  const { usuario } = useSesion();
  if (consulta.cargando) return <p role="status">Cargando perfil…</p>;
  if (consulta.error) return <div><p role="alert">{consulta.error}</p>
    <button type="button" onClick={consulta.recargar}>Reintentar</button></div>;
  return consulta.datos && <FormularioPerfil key={usuario.token} perfil={consulta.datos} />;
}

function FormularioPerfil({ perfil }) {
  const { usuario, activarSesion, rechazarCredencial } = useSesion();
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  async function guardar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    const form = new FormData(evento.currentTarget);
    const nombre = form.get("nombre").trim();
    const apellido = form.get("apellido").trim();
    if (!nombre || !apellido || nombre.length > 255 || apellido.length > 255) {
      setMensaje({ error: true, texto: "Ingresa nombre y apellido de hasta 255 caracteres." });
      return;
    }
    setOcupado(true);
    setMensaje(null);
    try {
      const datos = await editarPerfil({ nombre, apellido }, usuario.token);
      if (obtenerSesion()?.token === usuario.token) {
        activarSesion({ ...usuario, nombre: datos.nombre, apellido: datos.apellido });
        setMensaje({ texto: "Perfil actualizado." });
      }
    } catch (error) {
      rechazarCredencial(error, usuario.token);
      setMensaje({ error: true, texto: error.message });
    } finally {
      setOcupado(false);
    }
  }
  return <form onSubmit={guardar} className="card p-4">
    <label htmlFor="perfilNombre">Nombre</label>
    <input id="perfilNombre" name="nombre" autoComplete="given-name" defaultValue={perfil.nombre} required maxLength={255} className="form-control mb-3" />
    <label htmlFor="perfilApellido">Apellido</label>
    <input id="perfilApellido" name="apellido" autoComplete="family-name" defaultValue={perfil.apellido} required maxLength={255} className="form-control mb-3" />
    <label htmlFor="perfilCorreo">Correo electrónico</label>
    <input id="perfilCorreo" value={perfil.correo} readOnly className="form-control mb-3" />
    {mensaje && <p role={mensaje.error ? "alert" : "status"}>{mensaje.texto}</p>}
    <button className="btn btn-warning" disabled={ocupado}>Guardar cambios</button>
  </form>;
}
