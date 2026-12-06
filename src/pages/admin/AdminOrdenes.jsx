import PanelVentas from "../../components/PanelVentas";
import MenuAdmin from "./MenuAdmin";

export default function AdminOrdenes() {
  return <div className="d-flex min-vh-100 bg-light">
    <MenuAdmin />
    <PanelVentas />
  </div>;
}
