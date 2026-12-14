import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { SesionContext } from "../hooks/useSesion";
import Blogs from "../pages/Blogs";
import Nosotros from "../pages/Nosotros";
import Bienvenida from "./Bienvenida";
import LayoutTienda from "./LayoutTienda";

function abrirTienda(ruta = "/") {
  render(
    <SesionContext.Provider value={{ usuario: { rol: "CLIENTE", nombre: "Visita" }, cerrarSesion: vi.fn() }}>
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route element={<LayoutTienda />}>
            <Route index element={<main><Bienvenida /></main>} />
            <Route path="nosotros" element={<Nosotros />} />
            <Route path="blogs" element={<Blogs />} />
            <Route path="contacto" element={<main><h1>Contacto</h1></main>} />
            <Route path="foro" element={<main><h1>Foro</h1></main>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </SesionContext.Provider>,
  );
}

describe("Contenido de la tienda", () => {
  it("muestra una portada con encabezado, navegación, foto descrita y pie informativo", async () => {
    const visita = userEvent.setup();
    abrirTienda();

    expect(screen.getByRole("banner")).toHaveTextContent("Ferretería Los Maestros");
    expect(screen.getByRole("navigation", { name: "Navegación principal" })).toBeInTheDocument();
    const principal = within(screen.getByRole("main"));
    expect(principal.getByRole("heading", { level: 1 })).toHaveTextContent(/Construye con la confianza/);
    expect(principal.getByRole("img", { name: /martillos, alicates, destornilladores y niveles/i }))
      .toHaveAttribute("src", expect.stringContaining("herramientas-mesa.jpg"));
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Duoc UC");

    await visita.click(principal.getByRole("link", { name: "Contáctanos" }));
    expect(screen.getByRole("heading", { name: "Contacto", level: 1 })).toBeInTheDocument();
  });

  it("permite abrir el menú y viajar a Nosotros, con una foto y su procedencia", async () => {
    const visita = userEvent.setup();
    abrirTienda();

    const menu = screen.getByRole("navigation", { name: "Navegación principal" });
    await visita.click(within(menu).getByRole("button", { name: "Abrir menú" }));
    await waitFor(() => expect(document.getElementById("menu-principal")).toHaveClass("show"));
    await visita.click(within(menu).getByRole("link", { name: "Nosotros" }));
    expect(screen.getByRole("heading", { name: "Nuestra Historia", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /llaves, brocas, martillo y flexómetro/i }))
      .toHaveAttribute("src", expect.stringContaining("juego-herramientas.jpg"));
    expect(screen.getByRole("link", { name: /foto de Wilfredor/i }))
      .toHaveAttribute("href", "https://commons.wikimedia.org/wiki/File:Tools_5.jpg");
  });

  it("incluye dos artículos, un video con controles y enlaces a las guías y al foro", async () => {
    const visita = userEvent.setup();
    abrirTienda("/blogs");

    expect(screen.getAllByRole("article")).toHaveLength(2);
    const seccion = screen.getByRole("region", { name: "Lijado manual de madera tallada" });
    const video = seccion.querySelector("video");
    expect(video).toHaveAttribute("controls");
    expect(video).not.toHaveAttribute("autoplay");
    expect(video).toHaveAccessibleDescription(/curvas y las ranuras del relieve/i);
    const fuente = video.querySelector("source");
    expect(fuente).toHaveAttribute("type", "video/webm");
    expect(fuente).toHaveAttribute("src", expect.stringContaining("lijado-manual.webm"));
    expect(screen.getByRole("link", { name: /leer guía completa/i })).toHaveAttribute("href", "/blogs/1");
    expect(screen.getByRole("link", { name: /leer consejo completo/i })).toHaveAttribute("href", "/blogs/2");
    await visita.click(screen.getByRole("link", { name: "Foro de la comunidad" }));
    expect(screen.getByRole("heading", { name: "Foro", level: 1 })).toBeInTheDocument();
  });
});
