"use client";
import { useEffect } from "react";

// Activa el servicio que muestra la pantalla "sin internet".
// Si ya había una versión anterior, al llegar la nueva recarga la página una sola vez
// para que nadie se quede viendo el diseño o el logo viejo guardado.
export default function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const habiaUno = !!navigator.serviceWorker.controller;
    const alCambiar = () => {
      if (!habiaUno) return;
      try {
        if (sessionStorage.getItem("sw-recargado")) return;
        sessionStorage.setItem("sw-recargado", "1");
      } catch {}
      location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", alCambiar);
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).then((r) => r.update()).catch(() => {});
    return () => navigator.serviceWorker.removeEventListener("controllerchange", alCambiar);
  }, []);
  return null;
}
