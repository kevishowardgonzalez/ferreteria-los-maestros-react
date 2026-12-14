import juegoHerramientas from "../assets/juego-herramientas.jpg";

function Nosotros() {
  return (
    <main className="container py-4">
      <div className="row g-4 align-items-center">
        <div className="col-12 col-md-7">
          <h1 className="h2 mb-3 fw-bold text-dark">Nuestra Historia</h1>
          <p className="lead text-dark mb-4">
            <strong>Ferretería Los Maestros</strong> es una empresa familiar en La Serena con más de 22 años equipando faenas, contratistas y familias de la Región de Coquimbo.
          </p>
        </div>
        <figure className="col-12 col-md-5 mb-0">
          <img className="img-fluid rounded-3" src={juegoHerramientas} width="960" height="723"
            alt="Llaves, brocas, martillo y flexómetro ordenados sobre una superficie blanca" />
          <figcaption className="small mt-2">
            <a href="https://commons.wikimedia.org/wiki/File:Tools_5.jpg">Foto de Wilfredor · CC0</a>
          </figcaption>
        </figure>
      </div>

      <div className="row g-4 mt-2">
        <div className="col-12 col-md-4">
          <div className="card h-100 p-3 shadow-sm border border-secondary border-opacity-25 bg-white">
            <h2 className="h5 fw-bold text-dark">Experiencia</h2>
            <p className="text-secondary small mb-0">
              Asesoría técnica directa en herramientas y materiales de construcción.
            </p>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card h-100 p-3 shadow-sm border border-secondary border-opacity-25 bg-white">
            <h2 className="h5 fw-bold text-dark">Atención a Obras</h2>
            <p className="text-secondary small mb-0">
              Venta por mayor, convenios y stock permanente para contratistas.
            </p>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card h-100 p-3 shadow-sm border border-secondary border-opacity-25 bg-white">
            <h2 className="h5 fw-bold text-dark">Compromiso Local</h2>
            <p className="text-secondary small mb-0">
              Enraizados en La Serena, impulsando el trabajo de los maestros locales.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Nosotros;
