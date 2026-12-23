"use server";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/supabase/server";
import { procesarAvisos } from "@/lib/avisos";
import { correoListo, enviarCorreo, SITIO } from "@/lib/correo";

export type Res = { ok: boolean; msg: string };

async function esAdmin() {
  const u = await getUser(); if (!u) return null;
  const sb = await createClient();
  const { data } = await sb.from("profiles").select("role").eq("id", u.id).maybeSingle();
  return data?.role === "admin" ? sb : null;
}

export async function enviarRecordatorios(): Promise<Res> {
  const sb = await esAdmin(); if (!sb) return { ok: false, msg: "Sin permiso." };
  if (!correoListo()) return { ok: false, msg: "El correo automático aún no está configurado. Mientras tanto usa los botones de WhatsApp." };
  const r = await procesarAvisos(sb);
  return { ok: r.fallos === 0, msg: `Enviados: ${r.sesiones} recordatorios de sesión y ${r.pagos} avisos de pago.${r.sinCorreo ? ` ${r.sinCorreo} sin correo registrado.` : ""}${r.fallos ? ` ${r.fallos} no se pudieron enviar.` : ""}` };
}

export async function enviarCierre(pid: string): Promise<Res> {
  const sb = await esAdmin(); if (!sb) return { ok: false, msg: "Sin permiso." };
  if (!correoListo()) return { ok: false, msg: "El correo automático aún no está configurado." };
  const { data: p } = await sb.from("cons_pacientes").select("nombre,email_familia,cierre_mensaje,estado").eq("id", pid).maybeSingle();
  if (!p || p.estado !== "alta" || !p.cierre_mensaje) return { ok: false, msg: "Primero cierra el proceso." };
  if (!p.email_familia) return { ok: false, msg: "Falta el correo de la familia (pestaña Familia)." };
  try {
    await enviarCorreo(p.email_familia, `Cierre del proceso de ${p.nombre}`, `${p.cierre_mensaje}\n\nPuede ver el resumen en Mi espacio: ${SITIO}/mi-espacio`);
  } catch { return { ok: false, msg: "No se pudo enviar el correo." }; }
  await sb.from("cons_pacientes").update({ cierre_enviado_at: new Date().toISOString() }).eq("id", pid);
  return { ok: true, msg: "Mensaje de cierre enviado." };
}

export async function estadoCorreo(): Promise<boolean> { return correoListo(); }
