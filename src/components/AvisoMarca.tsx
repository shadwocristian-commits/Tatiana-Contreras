"use client";
import { useEffect, useState } from "react";

const CLAVE = "vincorai-aviso-marca-1";

// Aviso de una sola vez, solo para quien usa la app instalada:
// el icono de la pantalla de inicio lo cambia el teléfono por su cuenta y puede tardar.
export default function AvisoMarca() {
  const [ver, setVer] = useState(false);
  useEffect(() => {
    try {
      const instalada = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (instalada && !localStorage.getItem(CLAVE)) setVer(true);
    } catch {}
  }, []);
  if (!ver) return null;
  const cerrar = () => { try { localStorage.setItem(CLAVE, "1"); } catch {} setVer(false); };
  return (
    <div className="aviso-marca" role="status">
      <p><b>Actualizamos la app: ahora somos Vincorai.</b> Si en tu pantalla todavía ves el icono anterior, el teléfono lo cambiará solo en 1 o 2 días. Para verlo ya, quita la app e instálala de nuevo desde el navegador.</p>
      <button type="button" className="btn btn-pri" onClick={cerrar}>Entendido</button>
    </div>
  );
}
