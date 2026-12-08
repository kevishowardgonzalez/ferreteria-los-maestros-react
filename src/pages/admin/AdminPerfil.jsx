import MenuAdmin from "./MenuAdmin";
import PerfilApi from "../../components/PerfilApi";

export default function AdminPerfil() {
  return <div className="d-flex min-vh-100 bg-light">
    <MenuAdmin />
    <main className="flex-grow-1 p-4">
      <h1 className="h4">Perfil de usuario</h1>
      <PerfilApi />
    </main>
  </div>;
}
