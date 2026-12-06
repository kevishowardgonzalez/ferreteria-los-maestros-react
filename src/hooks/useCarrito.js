// src/hooks/useCarrito.js
import { useState, useEffect } from "react";
import { guardarCarrito, obtenerCarrito } from "../utils/persistencia";
import { useCarritoApi } from "./useCarritoApi";

export function useCarrito(usuario, rechazarCredencial) {
  const [carrito, setCarrito] = useState(() => obtenerCarrito());
  const token = usuario?.rol === "CLIENTE" ? usuario.token : undefined;
  const remoto = useCarritoApi(token, rechazarCredencial);

  useEffect(() => {
    if (!token) guardarCarrito(carrito);
  }, [carrito, token]);

  function agregarAlCarrito(producto) {
    setCarrito((prev) => {
      const itemExistente = prev.find((item) => item.id === producto.id);
      if (itemExistente) {
        if (itemExistente.cantidad < producto.stock) {
          return prev.map((item) =>
            item.id === producto.id
              ? { ...item, cantidad: item.cantidad + 1 }
              : item
          );
        } else {
          window.alert("No hay más stock disponible de este producto.");
          return prev;
        }
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  }

  function cambiarCantidad(id, nuevaCantidad) {
    setCarrito((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, cantidad: nuevaCantidad } : item
      )
    );
  }

  function eliminarDelCarrito(id) {
    setCarrito((prev) => prev.filter((item) => item.id !== id));
  }

  function vaciarCarrito() {
    setCarrito([]);
  }

  const cantidadTotalCarrito = (token ? remoto.carrito : carrito).reduce(
    (acc, item) => acc + item.cantidad,
    0
  );

  if (token) return { ...remoto, cantidadTotalCarrito, persistido: true };
  return {
    carrito,
    cantidadTotalCarrito,
    agregarAlCarrito,
    cambiarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
  };
}
