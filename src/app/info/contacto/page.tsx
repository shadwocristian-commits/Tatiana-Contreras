import Link from "next/link";
import { Brand } from "@/components/Redes";
import { CONTACTO } from "@/lib/contacto";

export const metadata = { title: "Contacto", description: "Informes, consultas y redes de Vincorai, Centro de Conexiones." };

export default function Contacto() {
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
        <section className="ct-card" aria-labelledby="inf-t">
          <h2 id="inf-t">Informes y consultas</h2>
          <div className="soc">
            <div className="soc-r soc-tel"><span className="soc-i"><Brand n="wa" /></span><span className="soc-t"><small>Teléfono y WhatsApp</small><b className="num">{CONTACTO.telefono}</b></span></div>
            <div className="soc-r soc-mail"><span className="soc-i"><Brand n="ml" /></span><span className="soc-t"><small>Correo</small><b className="mail">{CONTACTO.correo}</b></span></div>
          </div>
          <div className="ct-btns">
            <a className="btn btn-cta" href={CONTACTO.wa} target="_blank" rel="noopener noreferrer"><Brand n="wa" size={20} />Escribir por WhatsApp</a>
            <a className="btn btn-cta-o" href={CONTACTO.tel}><Brand n="ph" size={20} />Llamar</a>
            <a className="btn btn-cta-o" href={`mailto:${CONTACTO.correo}`}><Brand n="ml" size={20} />Escribir correo</a>
          </div>
          <p className="ct-note">¿Un problema con tu compra? También puedes usar el <Link href="/libro-de-reclamaciones"><b>Libro de Reclamaciones</b></Link>.</p>
        </section>
      </div>
    </div>
  );
}
