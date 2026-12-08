import PanelVentas from "../../components/PanelVentas";
import MenuAdmin from "./MenuAdmin";

export default function AdminOrdenes() {
  return <div className="panel-layout d-flex flex-column flex-md-row min-vh-100 bg-light">
    <MenuAdmin />
    <PanelVentas />
  </div>;
}
