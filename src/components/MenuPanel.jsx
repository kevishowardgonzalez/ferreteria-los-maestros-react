import { useId, useState } from "react";

export default function MenuPanel({ titulo, children }) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);

  return (
    <aside className="panel-menu bg-white border-bottom p-3">
      <button
        type="button"
        className="btn btn-outline-secondary d-md-none w-100"
        aria-controls={id}
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
      >
        <span aria-hidden="true">☰ </span>{titulo}
      </button>
      <div id={id} className={`panel-menu-contenido flex-column ${abierto ? "d-flex" : "d-none d-md-flex"}`}>
        {children}
      </div>
    </aside>
  );
}
