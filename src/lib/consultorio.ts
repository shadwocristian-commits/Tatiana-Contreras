export const SALAS = ["Sala 1", "Sala 2", "Virtual"] as const;
export const ESTADOS = ["programada", "confirmada", "realizada", "falto", "reprogramada", "cancelada"] as const;
export const ESTADO_LABEL: Record<string, string> = { programada: "Programada", confirmada: "Confirmada", realizada: "Realizada", falto: "Faltó", reprogramada: "Reprogramada", cancelada: "Cancelada" };
export const NIVELES = ["Por empezar", "En camino", "Casi logrado", "Logrado"];
export const HORA_INI = 8;
export const HORA_FIN = 20;

export type Paciente = {
  id: string; created_at: string; psicologa_id: string; nombre: string; edad: number | null; apoderado: string | null;
  telefono: string | null; familia_id: string | null; paquete_total: number | null; politica_aceptada: boolean;
  estado: "activo" | "pausa" | "alta"; cierre_mensaje: string | null; cerrado_at: string | null;
};
export type SesionPac = { id: string; nombre: string; telefono: string | null; apoderado: string | null };
export type Sesion = { id: string; paciente_id: string; psicologa_id: string; inicio: string; fin: string; sala: string; estado: string; paciente: SesionPac | null };
export type Meta = { id: string; paciente_id: string; texto: string; nivel: number; created_at: string };
export type Nota = { id: string; paciente_id: string; sesion_id: string | null; meta_id: string | null; privada: string; resumen_familia: string | null; publicada: boolean; created_at: string };
export type Espera = { id: string; nombre: string; edad: number | null; preferencia: string | null; telefono: string | null };
export type Bloqueo = { id: string; fecha: string; desde: string | null; hasta: string | null; motivo: string };

const OFF = 5 * 3600e3; // Lima: UTC-5 todo el año
const p2 = (n: number) => String(n).padStart(2, "0");
export const hoyLima = () => new Date(Date.now() - OFF).toISOString().slice(0, 10);
export function lima(iso: string) {
  const d = new Date(Date.parse(iso) - OFF);
  const h = d.getUTCHours(), m = d.getUTCMinutes();
  return { f: d.toISOString().slice(0, 10), h, m, t: `${p2(h)}:${p2(m)}` };
}
export function addDias(f: string, n: number) { const d = new Date(f + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export function lunesDe(f: string) { const d = new Date(f + "T00:00:00Z"); return addDias(f, -((d.getUTCDay() + 6) % 7)); }
export const isoLima = (f: string, t: string) => `${f}T${t.length === 5 ? t : t.slice(0, 5)}:00-05:00`;
export const finISO = (ini: string, min: number) => new Date(Date.parse(ini) + min * 60000).toISOString();
export const durMin = (s: { inicio: string; fin: string }) => Math.round((Date.parse(s.fin) - Date.parse(s.inicio)) / 60000);
export const fechaLarga = (f: string) => new Date(f + "T00:00:00Z").toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
export const fechaCorta = (f: string) => new Date(f + "T00:00:00Z").toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
export const diaCorto = (f: string) => new Date(f + "T00:00:00Z").toLocaleDateString("es-PE", { weekday: "short", timeZone: "UTC" }).replace(".", "");

export function waLink(tel: string | null | undefined, msg: string) {
  const d = (tel ?? "").replace(/\D/g, "");
  const n = d.length === 9 ? "51" + d : d;
  return `https://wa.me/${n}?text=${encodeURIComponent(msg)}`;
}
export function recordatorio(nombre: string, inicio: string) {
  const l = lima(inicio);
  return `Hola, le recordamos la sesión de ${nombre} el ${fechaLarga(l.f)} a las ${l.t}. ¿Nos confirma su asistencia? Si necesita cambiarla, avísenos con 24 horas de anticipación. Centro de Conexiones Vincorai.`;
}
export function errorAgenda(e: { code?: string; message?: string } | null) {
  if (!e) return "";
  if (e.code === "23P01") return "Ese horario ya está ocupado: la sala o la psicóloga tienen otra sesión a esa hora.";
  return "No se pudo guardar. Revisa los datos e inténtalo de nuevo.";
}
