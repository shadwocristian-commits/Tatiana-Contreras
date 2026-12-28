import type { SupabaseClient } from "@supabase/supabase-js";
import { addDias, fechaLarga, hoyLima, isoLima, lima } from "./consultorio";
import { enviarCorreo, SITIO } from "./correo";

type SesionAviso = { id: string; inicio: string; sala: string; estado: string; paciente: { nombre: string; email_familia: string | null; portal_activo: boolean; familia_consent: { correo?: boolean } | null } | null };
type PagoAviso = { id: string; concepto: string; monto: number; vence: string; paciente: { nombre: string; email_familia: string | null; familia_consent: { correo?: boolean } | null } | null };

/** Envía los recordatorios de mañana y los avisos de pago por vencer. Cada aviso se manda una sola vez. */
export async function procesarAvisos(sb: SupabaseClient) {
  const hoy = hoyLima(), man = addDias(hoy, 1);
  const r = { sesiones: 0, pagos: 0, sinCorreo: 0, fallos: 0 };
  const { data: ses } = await sb.from("cons_sesiones")
    .select("id,inicio,sala,estado,paciente:cons_pacientes(nombre,email_familia,portal_activo,familia_consent)")
    .in("estado", ["programada", "confirmada"]).is("recordatorio_at", null)
    .gte("inicio", isoLima(man, "00:00")).lt("inicio", isoLima(addDias(man, 1), "00:00"));
  for (const s of (ses ?? []) as unknown as SesionAviso[]) {
    const p = s.paciente; if (!p) continue;
    if (!p.email_familia || p.familia_consent?.correo === false) { r.sinCorreo++; continue; }
    const l = lima(s.inicio);
    try {
      await enviarCorreo(p.email_familia, `Recordatorio: sesión de mañana a las ${l.t}`,
        `Hola, le recordamos la sesión de ${p.nombre} el ${fechaLarga(l.f)} a las ${l.t} (${s.sala}).\n${s.estado === "confirmada" ? "Su asistencia ya está confirmada. Los esperamos." : p.portal_activo ? `Puede confirmar su asistencia o pedir un cambio en Mi espacio: ${SITIO}/mi-espacio` : "Por favor confírmenos su asistencia respondiendo este correo o por WhatsApp."}\nSi necesita cambiarla, avísenos con 24 horas de anticipación.\nGracias.`);
      await sb.from("cons_sesiones").update({ recordatorio_at: new Date().toISOString() }).eq("id", s.id);
      r.sesiones++;
    } catch { r.fallos++; }
  }
  const { data: pag } = await sb.from("cons_pagos").select("id,concepto,monto,vence,paciente:cons_pacientes(nombre,email_familia,familia_consent)")
    .eq("estado", "pendiente").is("aviso_at", null).lte("vence", addDias(hoy, 3));
  for (const g of (pag ?? []) as unknown as PagoAviso[]) {
    const p = g.paciente; if (!p) continue;
    if (!p.email_familia || p.familia_consent?.correo === false) { r.sinCorreo++; continue; }
    try {
      await enviarCorreo(p.email_familia, `${g.vence < hoy ? "Pago vencido" : "Pago pendiente"}: ${g.concepto}`,
        `Hola, le recordamos que el pago "${g.concepto}" de ${p.nombre} (S/ ${Number(g.monto).toFixed(2)}) ${g.vence < hoy ? "venció" : "vence"} el ${fechaLarga(g.vence)}.\nPuede subir su comprobante en Mi espacio: ${SITIO}/mi-espacio\nSi ya pagó, ignore este mensaje. Gracias.`);
      await sb.from("cons_pagos").update({ aviso_at: new Date().toISOString() }).eq("id", g.id);
      r.pagos++;
    } catch { r.fallos++; }
  }
  return r;
}
