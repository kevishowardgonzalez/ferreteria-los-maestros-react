import { normalizarRun } from "../../utils/run";
import { useState } from "react";

export default function FormularioUsuario({ cuenta, ocupado, guardar, cancelar }) {
  const [error, setError] = useState("");
  const existente = Boolean(cuenta.id);
  function enviar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    const valores = new FormData(evento.currentTarget);
    const nombre = valores.get("nombre").trim();
    const apellido = valores.get("apellido").trim();
    const rol = valores.get("rol");
    const run = existente ? cuenta.run : normalizarRun(valores.get("run"));
    if (!nombre || !apellido || !run) {
      setError("Completa nombre y apellido e ingresa un RUN válido.");
      return;
    }
    if (nombre.length > 255 || apellido.length > 255) {
      setError("El nombre y el apellido admiten hasta 255 caracteres.");
      return;
    }
    const password = valores.get("password");
    if (!existente && (!password.trim() || password.length < 4 || password.length > 10)) {
      setError("Ingresa una contraseña de 4 a 10 caracteres.");
      return;
    }
    const datos = existente ? { nombre, apellido, rol, activo: valores.has("activo") }
      : { nombre, apellido, rol, run, correo: valores.get("correo").trim(), password };
    setError("");
    guardar(datos);
  }
  const campos = [["nombre", "Nombre", "given-name"], ["apellido", "Apellido", "family-name"],
    ["run", "RUN", "off"], ["correo", "Correo electrónico", "email"]];
  return <form className="card p-3 mb-3" onSubmit={enviar}>
    <h2 className="h5">{existente ? "Editar usuario" : "Nuevo usuario"}</h2>
    {campos.map(([nombre, titulo, completar]) => <div key={nombre} className="mb-2">
      <label htmlFor={"usuario-" + nombre}>{titulo}</label>
      <input id={"usuario-" + nombre} name={nombre} type={nombre === "correo" ? "email" : "text"}
        defaultValue={cuenta[nombre]} autoComplete={completar} maxLength={255} required
        aria-describedby={nombre === "run" && !existente ? "usuario-run-ayuda" : undefined}
        readOnly={existente && ["run", "correo"].includes(nombre)} className="form-control" />
      {nombre === "run" && !existente && <small id="usuario-run-ayuda">Incluye el dígito verificador. Los puntos son opcionales.</small>}
    </div>)}
    {!existente && <div className="mb-2"><label htmlFor="usuario-password">Contraseña</label>
      <input id="usuario-password" name="password" type="password" autoComplete="new-password"
        required minLength={4} maxLength={10} className="form-control" /></div>}
    <label htmlFor="usuario-rol">Rol</label>
    <select id="usuario-rol" name="rol" defaultValue={cuenta.rol ?? "CLIENTE"} className="form-select mb-2">
      <option>CLIENTE</option><option>VENDEDOR</option><option>ADMIN</option>
    </select>
    {existente && <label className="mb-2"><input type="checkbox" name="activo" defaultChecked={cuenta.activo} /> Cuenta activa</label>}
    {error && <p role="alert">{error}</p>}
    <div><button className="btn btn-primary me-2" disabled={ocupado}>Guardar usuario</button>
      <button className="btn btn-outline-secondary" type="button" disabled={ocupado} onClick={cancelar}>Cancelar</button></div>
  </form>;
}
