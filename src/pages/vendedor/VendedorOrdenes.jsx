import PanelVentas from "../../components/PanelVentas";
import MenuVendedor from "./MenuVendedor";

export default function VendedorOrdenes() {
  return <div className="panel-layout d-flex flex-column flex-md-row min-vh-100 bg-light">
    <MenuVendedor />
    <PanelVentas />
  </div>;
}
