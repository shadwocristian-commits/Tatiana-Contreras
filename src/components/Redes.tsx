import { CONTACTO } from "@/lib/contacto";

const P: Record<string, string> = {
  ig: "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.2-3.2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z",
  fb: "M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.9.4-1.7 1.8-1.7h1.6V3.8S15.6 3.5 14.3 3.5c-2.7 0-4.4 1.6-4.4 4.5v2.5H7v3.3h2.9V22h3.6Z",
  tt: "M16.6 2h-3.2v13.2a2.8 2.8 0 1 1-2.8-2.8c.3 0 .6 0 .8.1V9.2a6 6 0 1 0 5.2 5.9V8.5a7.4 7.4 0 0 0 4.3 1.4V6.7a4.3 4.3 0 0 1-4.3-4.7Z",
  ph: "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1l-2.2 2.2Z",
  ml: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 2v.5l8 5 8-5V6H4Zm16 3-8 5-8-5v9h16V9Z",
  wa: "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z",
};

export function Brand({ n, size = 24 }: { n: string; size?: number }) {
  return <svg className="brand-i" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={P[n]} fill="currentColor" /></svg>;
}

/** Lista de redes + teléfono + correo (pie de página). */
export function RedesLista() {
  return (
    <div className="soc">
      {CONTACTO.redes.map((r) => (
        <a key={r.id} className={`soc-r soc-${r.id}`} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre}: ${r.usuario} (se abre en otra pestaña)`}>
          <span className="soc-i"><Brand n={r.id} /></span>
          <span className="soc-t"><b>{r.nombre}</b><small>{r.usuario}</small></span>
        </a>
      ))}
      <a className="soc-r soc-tel" href={CONTACTO.wa} target="_blank" rel="noopener noreferrer" aria-label={`Informes y consultas por WhatsApp: ${CONTACTO.telefono}`}>
        <span className="soc-i"><Brand n="wa" /></span>
        <span className="soc-t"><small>Informes y consultas</small><b className="num">{CONTACTO.telefono}</b></span>
      </a>
      <a className="soc-r soc-mail" href={`mailto:${CONTACTO.correo}`} aria-label={`Escribir a ${CONTACTO.correo}`}>
        <span className="soc-i"><Brand n="ml" /></span>
        <span className="soc-t"><small>Correo</small><b className="mail">{CONTACTO.correo}</b></span>
      </a>
    </div>
  );
}

/** Franja compacta para después de obtener un material. */
export function RedesFranja() {
  return (
    <div className="gracias">
      <b>Gracias por llevarte este material.</b>
      <span>Síguenos para conocer más novedades.</span>
      <div className="gracias-r">
        {CONTACTO.redes.map((r) => (
          <a key={r.id} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre}, se abre en otra pestaña`} className={`soc-${r.id}`}><Brand n={r.id} size={22} /></a>
        ))}
      </div>
    </div>
  );
}
