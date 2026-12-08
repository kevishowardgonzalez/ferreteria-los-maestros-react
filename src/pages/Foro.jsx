import { useEffect, useState } from "react";
import { useSesion } from "../hooks/useSesion";
import { comentar, eliminarPublicacion, listarPublicaciones, publicar } from "../services/foro";

export default function Foro() {
  const { usuario } = useSesion();
  return <ForoComunidad key={usuario?.token ?? "publico"} />;
}

function ForoComunidad() {
  const { usuario, rechazarCredencial } = useSesion();
  const [estado, setEstado] = useState(null);
  const [revision, setRevision] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const recargar = () => { setEstado(null); setRevision((n) => n + 1); };
  useEffect(() => {
    let vigente = true;
    listarPublicaciones().then((datos) => { if (vigente) setEstado({ datos }); })
      .catch((error) => { if (vigente) setEstado({ error: error.message }); });
    return () => { vigente = false; };
  }, [revision]);

  async function operar(solicitud, form) {
    if (ocupado || !usuario) return;
    setOcupado(true);
    setError("");
    try {
      await solicitud(usuario.token);
      form?.reset();
      recargar();
    } catch (error) {
      rechazarCredencial(error, usuario.token);
      setError(error.message);
    } finally {
      setOcupado(false);
    }
  }

  function escribir(evento, id) {
    evento.preventDefault();
    const form = evento.currentTarget;
    const valores = new FormData(form);
    const contenido = valores.get("contenido").trim();
    const titulo = valores.get("titulo")?.trim();
    if (!contenido || (!id && !titulo)) {
      setError("Completa los campos del foro.");
      return;
    }
    const datos = { contenido, autorNombre: [usuario.nombre, usuario.apellido].filter(Boolean).join(" ") };
    void operar((token) => id ? comentar(id, datos, token) : publicar({ ...datos, titulo }, token), form);
  }

  return <main className="container py-4">
    <h1 className="h2">Foro de la comunidad</h1>
    {usuario && <FormularioForo ocupado={ocupado} enviar={escribir} />}
    {error && <p role="alert">{error}</p>}
    {!estado && <p role="status">Cargando publicaciones…</p>}
    {estado?.error && <p role="alert">{estado.error} <button type="button" onClick={recargar}>Reintentar</button></p>}
    {estado?.datos?.length === 0 && <p>Aún no hay publicaciones.</p>}
    {estado?.datos?.map((pub) => <article className="card p-3 mb-3" key={pub.id}>
      <h2 className="h5">{pub.titulo}</h2>
      <p>{pub.contenido}</p><p className="text-muted">{pub.autorNombre}</p>
      {pub.comentarios.map((c) => <blockquote key={c.id} className="border-start ps-3">
        <p className="mb-0">{c.contenido}</p><footer>{c.autorNombre}</footer>
      </blockquote>)}
      {usuario && <FormularioForo id={pub.id} ocupado={ocupado} enviar={escribir} />}
      {usuario?.rol === "ADMIN" && <button className="btn btn-outline-danger align-self-start" type="button"
        disabled={ocupado} onClick={() => {
          if (window.confirm("¿Eliminar esta publicación?")) void operar((token) => eliminarPublicacion(pub.id, token));
        }}>Eliminar publicación</button>}
    </article>)}
  </main>;
}

function FormularioForo({ id, ocupado, enviar }) {
  return <form className="mb-3" onSubmit={(e) => enviar(e, id)}>
    {!id && <div className="mb-2"><label htmlFor="tituloForo">Título</label>
      <input className="form-control" id="tituloForo" name="titulo" required maxLength={150} /></div>}
    <label htmlFor={"foro-contenido-" + (id ?? "nuevo")}>{id ? "Comentario" : "Publicación"}</label>
    <textarea className="form-control mb-2" id={"foro-contenido-" + (id ?? "nuevo")} name="contenido"
      required maxLength={id ? 1000 : 2000} />
    <button className="btn btn-outline-primary" disabled={ocupado}>{id ? "Comentar" : "Publicar"}</button>
  </form>;
}
