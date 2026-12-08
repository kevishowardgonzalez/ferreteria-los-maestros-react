import { useSesion } from "../hooks/useSesion";
import { useState } from "react";
import { Form, Button } from "react-bootstrap";
import { enviarContacto } from "../services/contacto";

const campos = [
  ["nombre", "Nombre completo", 3, 100, "text", "name"],
  ["correo", "Correo electrónico", 1, 254, "email", "email"],
  ["asunto", "Asunto", 4, 150, "text"],
  ["mensaje", "Mensaje o consulta", 10, 2000, "textarea"],
];

export default function Contacto() {
  const sesion = useSesion();
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null);
  async function enviar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    const form = evento.currentTarget;
    const valores = new FormData(form);
    const datos = Object.fromEntries(campos.map(([campo]) => [campo, valores.get(campo).trim()]));
    const invalido = campos.find(([campo, , min, max]) => datos[campo].length < min || datos[campo].length > max);
    if (invalido) {
      setAviso({ error: true, texto: invalido[1] + " debe tener entre " + invalido[2] + " y " + invalido[3] + " caracteres." });
      return;
    }
    setOcupado(true);
    setAviso(null);
    try {
      await enviarContacto(datos, sesion?.usuario?.token);
      form.reset();
      setAviso({ texto: "Mensaje recibido." });
    } catch (error) {
      sesion?.rechazarCredencial(error, sesion.usuario?.token);
      const validacion = error.estado === 400 && campos.map(([campo, etiqueta]) =>
        error.datos?.[campo] && etiqueta + ". " + error.datos[campo]).filter(Boolean).join(" ");
      setAviso({ error: true, texto: validacion || error.message });
    } finally {
      setOcupado(false);
    }
  }
  return <main className="container py-4" style={{ maxWidth: 600 }}>
    <h1 className="h2">Contacto</h1>
    <p>¿Tienes dudas sobre un pedido o necesitas una cotización?</p>
    <Form onSubmit={enviar} className="card p-4 shadow-sm">
      {campos.map(([campo, etiqueta, min, max, tipo, autoComplete]) =>
        <Form.Group key={campo} controlId={"contacto-" + campo} className="mb-3">
          <Form.Label>{etiqueta}</Form.Label>
          <Form.Control name={campo} as={tipo === "textarea" ? "textarea" : "input"} type={tipo}
            required minLength={min} maxLength={max} autoComplete={autoComplete} />
        </Form.Group>)}
      {aviso && <p role={aviso.error ? "alert" : "status"}>{aviso.texto}</p>}
      <Button type="submit" variant="warning" disabled={ocupado}>Enviar mensaje</Button>
    </Form>
  </main>;
}
