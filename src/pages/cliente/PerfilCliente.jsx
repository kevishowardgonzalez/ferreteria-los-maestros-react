import { Link } from "react-router-dom";
import PerfilApi from "../../components/PerfilApi";

export default function PerfilCliente() {
  return <main className="container py-4" style={{ maxWidth: 600 }}>
    <header className="d-flex justify-content-between align-items-center mb-3">
      <h1 className="h4">Mi perfil</h1><Link to="/cliente/compras">Mis compras</Link>
    </header>
    <PerfilApi />
  </main>;
}
