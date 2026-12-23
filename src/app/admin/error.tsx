"use client";
import { useEffect } from "react";

// Error del panel: se muestra el motivo para poder corregirlo (solo lo ve quien ya entró al panel).
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Error del panel:", error); }, [error]);
  return (
    <div className="adm-c" role="alert" style={{ display: "grid", gap: 12, maxWidth: 720 }}>
      <h2 style={{ margin: 0 }}>Algo salió mal en esta página</h2>
      <p style={{ margin: 0 }}>Pulsa Reintentar. Si sigue igual, envía una captura de esta pantalla.</p>
      <p style={{ margin: 0, fontFamily: "monospace", fontSize: 13, wordBreak: "break-word", color: "var(--muted)" }}>
        {error.message}{error.digest ? ` · código ${error.digest}` : ""}
      </p>
      <div><button className="btn btn-ok" onClick={reset}>Reintentar</button></div>
    </div>
  );
}
