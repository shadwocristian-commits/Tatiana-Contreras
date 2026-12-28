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
  portal_activo: boolean; portal_consent_at: string | null; email_familia: string | null; cierre_enviado_at: string | null;
};
export type Tarea = { id: string; paciente_id: string; product_id: string | null; titulo: string; indicaciones: string | null; vence: string | null; respuesta: string | null; animo: string | null; comentario: string | null; respondida_at: string | null; revisada: boolean; comentario_psicologa?: string | null; revisada_at?: string | null; created_at: string };
export type Pago = { id: string; paciente_id: string; concepto: string; monto: number; vence: string; estado: "pendiente" | "comprobante" | "pagado"; comprobante_path: string | null; comprobante_at: string | null; pagado_at: string | null };
export type Obs = { id: string; valor: string; created_at: string };
export const RESP_LABEL: Record<string, string> = { hecho: "Hecho", a_medias: "A medias", no_pudimos: "No pudimos" };
export const ANIMO_LABEL: Record<string, string> = { bien: "😊 Bien", regular: "😐 Regular", dificil: "😟 Difícil" };
export const OBS_LABEL: Record<string, string> = { mucho: "avances notables", poco: "algunos avances", aun: "todavía no ven cambios" };
export const soles = (n: number) => `S/ ${Number(n).toFixed(2).replace(/\.00$/, "")}`;
export function diasHasta(f: string) { return Math.round((Date.parse(f + "T00:00:00Z") - Date.parse(hoyLima() + "T00:00:00Z")) / 864e5); }
export type SesionPac = { id: string; nombre: string; telefono: string | null; apoderado: string | null };
export type Sesion = { oculta?: string; cambio_pedido?: boolean; cambio_motivo?: string | null; id: string; paciente_id: string; psicologa_id: string; inicio: string; fin: string; sala: string; estado: string; paciente: SesionPac | null };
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

export function chipPago(g: Pago) {
  if (g.estado === "pagado") return { t: "Pagado", c: "ok" };
  if (g.estado === "comprobante") return { t: "Comprobante por confirmar", c: "warn" };
  const d = diasHasta(g.vence);
  return d < 0 ? { t: "Vencido", c: "bad" } : d <= 3 ? { t: d === 0 ? "Vence hoy" : `Vence en ${d} días`, c: "warn" } : { t: "Al día", c: "ok" };
}
