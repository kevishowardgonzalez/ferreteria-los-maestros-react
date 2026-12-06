import PanelVentas from "../../components/PanelVentas";
import MenuVendedor from "./MenuVendedor";

export default function VendedorOrdenes() {
  return <div className="d-flex min-vh-100 bg-light">
    <MenuVendedor />
    <PanelVentas />
  </div>;
}
