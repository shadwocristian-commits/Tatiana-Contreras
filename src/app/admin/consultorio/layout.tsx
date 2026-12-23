import ConsTabs from "@/components/ConsTabs";
import Tour, { type Paso } from "@/components/Tour";

const PASOS: Paso[] = [
  { t: "kpis", titulo: "Tu día de un vistazo", texto: "Aquí ves las sesiones de hoy, los pacientes activos, lo que falta cobrar y los pendientes." },
  { t: "tabs", titulo: "Cuatro zonas", texto: "Hoy, Agenda, Pacientes y Equipo. Desde Pacientes creas una ficha nueva con su paquete de sesiones." },
  { t: "agenda", titulo: "Agenda sin choques", texto: "Programa sesiones por sala. Si dos coinciden en el mismo horario, el sistema avisa y no deja guardar. Los horarios de otras psicólogas salen como Ocupada." },
  { t: "pendientes", titulo: "Pendientes", texto: "Comprobantes por confirmar, tareas respondidas por la familia y cambios de sesión que piden." },
  { t: "avisos", titulo: "Avisos por correo", texto: "Recordatorio el día antes y aviso de pago. También puedes recordar por WhatsApp con un toque desde Pendientes." },
  { t: "pacientes", titulo: "Ficha del paciente", texto: "Dentro de cada ficha: notas privadas, resumen para la familia, metas, tareas, pagos y el botón para activar Mi espacio." },
  { t: "ayuda", titulo: "¿Dudas luego?", texto: "Pulsa este botón cuando quieras para ver la guía otra vez." },
];

export const metadata = { title: "Consultorio" };

export default function ConsultorioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="adm-top"><h1>Consultorio</h1><span data-tour="ayuda"><Tour pasos={PASOS} clave="vincorai-guia-consultorio" /></span></div>
      <div data-tour="tabs"><ConsTabs /></div>
      {children}
    </>
  );
}
