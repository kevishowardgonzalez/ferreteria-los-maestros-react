// src/components/Bienvenida.jsx
import { Link } from "react-router-dom";
import { Container } from "react-bootstrap";
import herramientasMesa from "../assets/herramientas-mesa.jpg";

function Bienvenida() {
  return (
    <section
      aria-labelledby="titulo-bienvenida"
      className="bg-dark text-white py-5 rounded-4 my-4 shadow-sm p-4 p-md-5 border border-secondary"
      style={{ backgroundColor: "#1e293b" }}
    >
      <Container className="px-0">
        <div className="row g-4 align-items-center">
          <div className="col-12 col-lg-7">
            <p className="text-warning text-uppercase fw-bold mb-2 small">
              Materiales & Herramientas
            </p>
            <h1 id="titulo-bienvenida" className="display-6 fw-bold mb-3">
              Construye con la confianza de los verdaderos Maestros
            </h1>
            <p className="lead text-light mb-4 mx-auto">
              Más de 22 años equipando a maestros de obra, contratistas
              y familias de la Región de Coquimbo con stock garantizado.
            </p>
            <Link to="/contacto" className="btn btn-warning fw-bold px-4 text-dark">
              Contáctanos
            </Link>
          </div>
          <figure className="col-12 col-lg-5 mb-0">
            <img className="img-fluid rounded-3" src={herramientasMesa} width="960" height="720"
              alt="Martillos, alicates, destornilladores y niveles sobre una mesa de trabajo" />
            <figcaption className="small mt-2">
              <a className="link-light" href="https://commons.wikimedia.org/wiki/File:Table_of_hand_tools.jpg">
                Foto de Jonathan Cutrer · CC0
              </a>
            </figcaption>
          </figure>
        </div>
      </Container>
    </section>
  );
}

export default Bienvenida;
