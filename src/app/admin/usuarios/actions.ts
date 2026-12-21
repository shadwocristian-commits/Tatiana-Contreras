"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

function done(kind: "ok" | "err", msg: string): never {
  redirect(`/admin/usuarios?${kind}=${encodeURIComponent(msg)}`);
}

async function rpc(fn: string, args: Record<string, unknown>, okMsg: string) {
  const sb = await createClient();
  const { error } = await sb.rpc(fn, args);
  revalidatePath("/admin/usuarios");
  if (error) done("err", error.message.includes("forbidden") ? "No tienes permiso." : error.message);
  done("ok", okMsg);
}

export async function setSuspended(fd: FormData) {
  const suspend = fd.get("suspend") === "1";
  await rpc("admin_set_suspended", { target: String(fd.get("id")), suspend }, suspend ? "Cuenta suspendida." : "Cuenta reactivada.");
}

export async function deleteUser(fd: FormData) {
  if (String(fd.get("confirm")).trim() !== "ELIMINAR") done("err", "Escribe ELIMINAR para confirmar.");
  await rpc("admin_delete_user", { target: String(fd.get("id")) }, "Cuenta eliminada.");
}

export async function setRole(fd: FormData) {
  const email = String(fd.get("email") ?? "");
  const r = String(fd.get("role"));
  const role = r === "familia" || r === "publico" ? r : "admin";
  const ok = role === "admin" ? "Acceso de administradora concedido." : role === "familia" ? "La cuenta ahora es de familia." : "La cuenta ahora es de público en general.";
  await rpc("admin_set_role", { target_email: email, new_role: role }, ok);
}

export async function sendReset(fd: FormData) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) done("err", "Sesión vencida.");
  const { data: me } = await sb.from("profiles").select("role").eq("id", user!.id).maybeSingle();
  if (me?.role !== "admin") done("err", "No tienes permiso.");
  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const email = String(fd.get("email"));
  const captchaToken = String(fd.get("token") ?? "");
  if (!captchaToken) done("err", "No se pudo verificar la seguridad. Inténtalo otra vez.");
  const { error } = await sb.auth.resetPasswordForEmail(email, { captchaToken, redirectTo: `${origin}/auth/callback?next=/cuenta/nueva-clave` });
  if (error) done("err", "No se pudo enviar el correo. Revisa la configuración de correo.");
  done("ok", `Correo de restablecimiento enviado a ${email}.`);
}

export async function setTempPassword(fd: FormData) {
  const pw = String(fd.get("pw") ?? "");
  await rpc("admin_set_temp_password", { target: String(fd.get("id")), new_password: pw }, "Contraseña temporal puesta. Compártela por un medio privado; sus sesiones abiertas se cerraron.");
}

export type NuevaState = { error?: string; ok?: { email: string; password: string; type: string; nombre: string } };

function genClave() {
  const L = "abcdefghjkmnpqrstuvwxyz", U = "ABCDEFGHJKMNPQRSTUVWXYZ", D = "23456789";
  const pick = (s: string) => s[crypto.getRandomValues(new Uint32Array(1))[0] % s.length];
  return `${pick(U)}${pick(L)}${pick(L)}${pick(L)}-${pick(L)}${pick(L)}${pick(U)}${pick(D)}-${pick(D)}${pick(D)}`;
}

export async function crearCuenta(_prev: NuevaState, fd: FormData): Promise<NuevaState> {
  const sb = await createClient();
  const type = String(fd.get("type") ?? "");
  const first = String(fd.get("first") ?? "").trim(), last = String(fd.get("last") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim();
  if (type !== "familia" && type !== "publico") return { error: "Elige el tipo de cuenta: familia o público en general." };
  const password = genClave();
  const { error } = await sb.rpc("admin_create_user", {
    p_email: email, p_first: first, p_last: last, p_phone: String(fd.get("phone") ?? "").replace(/\s/g, ""),
    p_dni: String(fd.get("dni") ?? "").trim(), p_district: String(fd.get("district") ?? "").trim(),
    p_type: type, p_password: password, p_must_change: fd.get("must") === "on",
  });
  revalidatePath("/admin/usuarios");
  if (error) return { error: error.message.includes("forbidden") ? "No tienes permiso." : error.message };
  return { ok: { email: email.toLowerCase(), password, type, nombre: `${first} ${last}` } };
}
