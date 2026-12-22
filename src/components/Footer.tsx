import Link from "next/link";
import { Icon } from "./Icons";
import { RedesLista } from "./Redes";

export default function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ftr-grid">
          <div>
            <img className="ftr-logo" src="/images/logo-f-1x.png" srcSet="/images/logo-f-1x.png 1x, /images/logo-f-2x.png 2x, /images/logo-f-3x.png 3x" loading="lazy" decoding="async" alt="Vincorai, Centro de Conexiones" width={170} height={115} />
            <p style={{ margin: 0, maxWidth: 360 }}>Materiales digitales para terapia clínica y maestra sombra: fichas, tarjetas y guías listas para descargar e imprimir.</p>
          </div>
          <div>
            <h3>Tienda</h3>
            <Link href="/tienda"><Icon n="grid_view" />Todos los materiales</Link>
            <Link href="/tienda?area=clinica"><Icon n="psychology" />Clínica</Link>
            <Link href="/maestra-sombra"><Icon n="diversity_1" />Maestra sombra</Link>
            <Link href="/tienda?gratis=1"><Icon n="redeem" />Gratis</Link>
          </div>
          <div>
            <h3>Información</h3>
            <Link href="/#guia"><Icon n="help" />Cómo funciona</Link>
            <Link href="/info/contacto"><Icon n="mail" />Contacto</Link>
            <Link href="/info/terminos"><Icon n="gavel" />Términos y condiciones</Link>
            <Link href="/info/privacidad"><Icon n="lock" />Política de privacidad</Link>
            <Link href="/libro-de-reclamaciones"><Icon n="menu_book" />Libro de Reclamaciones</Link>
          </div>
          <div>
            <h3>Síguenos</h3>
            <RedesLista />
          </div>
        </div>
        <p className="aviso">
          © {new Date().getFullYear()} Vincorai, Centro de Conexiones. Los materiales son recursos de apoyo y no reemplazan la evaluación, el diagnóstico ni el tratamiento de un profesional. Si estás en una crisis, llama a la Línea 113 (MINSA) o a emergencias.
        </p>
      </div>
    </footer>
  );
}
