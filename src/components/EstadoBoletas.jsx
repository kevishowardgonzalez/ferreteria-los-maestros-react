export default function EstadoBoletas({ cargando, error, recargar, children }) {
  if (cargando) return <p role="status">Cargando boletas...</p>;
  if (error) return <div>
    <p role="alert">{error}</p>
    <button className="btn btn-outline-secondary" type="button" onClick={recargar}>Reintentar</button>
  </div>;
  return children;
}
