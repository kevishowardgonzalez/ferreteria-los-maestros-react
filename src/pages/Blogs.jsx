// src/pages/Blogs.jsx
import { Row, Col, Card, Badge } from "react-bootstrap";
import { Link } from "react-router-dom";
import lijadoManual from "../assets/lijado-manual.webm";

function Blogs() {
  return (
    <main className="container py-4">
      <h1 className="h2 mb-4 fw-bold">Guías Técnicas y Noticias</h1>

      <Row className="g-4">
        {/* Noticia 1 */}
        <Col xs={12} md={6}>
          <Card as="article" className="h-100 shadow-sm border-0 p-3">
            <Badge bg="warning" text="dark" className="w-auto align-self-start mb-2">
              Guía #1
            </Badge>
            <h2 className="h5 fw-bold">
              Cómo elegir el cemento según el clima de La Serena
            </h2>
            <p className="text-muted small flex-grow-1">
              Factores clave sobre la salinidad costera, fraguado y cómo proteger tus obras de la humedad marina.
            </p>
            <Link to="/blogs/1" className="btn btn-outline-dark btn-sm mt-2 align-self-start">
              Leer guía completa →
            </Link>
          </Card>
        </Col>

        {/* Noticia 2 */}
        <Col xs={12} md={6}>
          <Card as="article" className="h-100 shadow-sm border-0 p-3">
            <Badge bg="warning" text="dark" className="w-auto align-self-start mb-2">
              Consejo #2
            </Badge>
            <h2 className="h5 fw-bold">
              Mantenimiento de herramientas eléctricas
            </h2>
            <p className="text-muted small flex-grow-1">
              Revisión periódica de escobillas, limpieza de polvo en percutores y cuidado de baterías de litio.
            </p>
            <Link to="/blogs/2" className="btn btn-outline-dark btn-sm mt-2 align-self-start">
              Leer consejo completo →
            </Link>
          </Card>
        </Col>
      </Row>
      <section className="mt-4 card shadow-sm border-0 p-3 p-md-4" aria-labelledby="titulo-lijado">
        <h2 id="titulo-lijado" className="h5 fw-bold text-dark">Lijado manual de madera tallada</h2>
        <div id="descripcion-lijado" className="text-secondary mb-3">
          <p>En un plano cercano en blanco y negro, un poste de madera tallado descansa entre virutas.
            Una mano frota la pieza con pasadas cortas, recorriendo las curvas y las ranuras del relieve.</p>
          <p className="mt-2">Hacia la mitad del video, la demostración sigue con un guante y se desplaza
            a otra parte del poste mientras la pieza permanece horizontal.</p>
        </div>
        <figure className="mx-auto mb-0 w-100 video-guia">
          <video aria-labelledby="titulo-lijado" aria-describedby="descripcion-lijado" className="d-block w-100 rounded bg-dark"
            controls playsInline preload="metadata">
            <source src={lijadoManual} type="video/webm" />
            Tu navegador no puede reproducir el video.
          </video>
          <figcaption className="small mt-2">
            <a href="https://commons.wikimedia.org/wiki/File:2012_-_Hand-Sanding_A_Carved_Wood_Pole.webm">
              Video original de Brian Otto
            </a>{" · "}
            <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>
            {" · Versión WebM de 240p de Wikimedia Commons."}
          </figcaption>
        </figure>
      </section>
      <Link to="/foro" className="btn btn-outline-primary mt-4">Foro de la comunidad</Link>
    </main>
  );
}

export default Blogs;
