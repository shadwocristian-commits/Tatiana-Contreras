import Link from "next/link";
import { Brand } from "@/components/Redes";
import { CONTACTO } from "@/lib/contacto";
import MensajeForm from "@/components/MensajeForm";

export const metadata = { title: "Contacto", description: "Informes, consultas y redes de Vincorai, Centro de Conexiones." };

export default async function Contacto({ searchParams }: { searchParams: Promise<{ material?: string }> }) {
  const material = ((await searchParams).material ?? "").slice(0, 200) || undefined;
  return (
    <div className="wrap">
      <div className="ct">
        <section>
          <h1 className="legal-t" style={{ marginBottom: 8 }}>Hablemos</h1>
          <p className="ct-lead">{CONTACTO.intro}</p>
          <div className="soc ct-soc">
            {CONTACTO.redes.map((r) => (
              <a key={r.id} className={`soc-r soc-${r.id}`} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre}: ${r.usuario} (se abre en otra pestaña)`}>
                <span className="soc-i"><Brand n={r.id} /></span>
                <span className="soc-t"><b>{r.nombre}</b><small>{r.usuario}</small></span>
              </a>
            ))}
          </div>
        </section>
        <section className="ct-card" id="mensaje" aria-labelledby="inf-t">
          <h2 id="inf-t">Déjanos un mensaje</h2>
          <p className="ct-note" style={{ marginTop: -6 }}>Lo leemos y te respondemos por correo.</p>
          <MensajeForm material={material} />
          <a className="info-row" href={CONTACTO.wa} target="_blank" rel="noopener noreferrer">
            <Brand n="wa" size={26} />
            <span><b>¿Problemas con tu contraseña o sesión?</b><small>Escríbenos por WhatsApp: {CONTACTO.telefono}</small></span>
          </a>
          <a className="info-row" href={`mailto:${CONTACTO.correo}`}>
            <Brand n="ml" size={26} />
            <span><b>Correo</b><small className="mail">{CONTACTO.correo}</small></span>
          </a>
          <p className="ct-note">¿Un problema con tu compra? También puedes usar el <Link href="/libro-de-reclamaciones"><b>Libro de Reclamaciones</b></Link>.</p>
        </section>
      </div>
    </div>
  );
}
