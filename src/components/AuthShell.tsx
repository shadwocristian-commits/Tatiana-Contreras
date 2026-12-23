import AccessCard from "./AccessCard";
import { Icon } from "./Icons";
import Ayuda from "./Ayuda";
import { CONTACTO } from "@/lib/contacto";

export default function AuthShell({ initial, next }: { initial: "ingresar" | "registro"; next?: string }) {
  return (
    <div className="auth">
      <section className="auth-g" aria-label="Cómo funciona la tienda">
        <div className="halo"><img src="/images/guia.png" alt="Guía virtual de Vincorai" /></div>
        <h1>Materiales para terapia, listos para usar</h1>
        <div className="bubble">¡Hola! Soy tu guía. Te acompaño paso a paso por la tienda.</div>
        <ol>
          <li><Icon n="search" />Elige entre 6 tipos de terapia</li>
          <li><Icon n="download" />Obtén tu material y descárgalo</li>
          <li><Icon n="star" />Califica y comenta lo que usaste</li>
        </ol>
      </section>
      <div className="auth-f"><AccessCard initial={initial} next={next} /><Ayuda href={CONTACTO.wa} externo tipo="wa" titulo="¿Problemas con tu contraseña o sesión?" sub={`Escríbenos por WhatsApp: ${CONTACTO.telefono}`} /></div>
    </div>
  );
}
