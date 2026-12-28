// Ayudas para los trabajos y fotos que sube la familia o la psicóloga (carpeta privada "trabajos").
import type { SupabaseClient } from "@supabase/supabase-js";

export type Archivo = { id: string; tarea_id: string; subido_por: "familia" | "psicologa"; nombre: string; tipo: string; bytes: number; path: string; fecha?: string; created_at?: string };

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_POR_TAREA = 5;
export const ACEPTA = ".jpg,.jpeg,.png,.webp,.pdf,.docx,image/*";
export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf", [DOCX]: "docx" };

/** Detecta el tipo real mirando los primeros bytes, no el nombre. */
export async function tipoReal(f: Blob): Promise<{ tipo: string } | { error: string }> {
  const b = new Uint8Array(await f.slice(0, 12).arrayBuffer());
  const t = (...x: number[]) => x.every((v, i) => b[i] === v);
  if (t(0xff, 0xd8, 0xff)) return { tipo: "image/jpeg" };
  if (t(0x89, 0x50, 0x4e, 0x47)) return { tipo: "image/png" };
  if (t(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { tipo: "image/webp" };
  if (t(0x25, 0x50, 0x44, 0x46)) return { tipo: "application/pdf" };
  if (t(0xd0, 0xcf, 0x11, 0xe0)) return { error: "Los archivos Word antiguos (.doc) no se aceptan. Guárdalo como .docx o PDF." };
  if (t(0x50, 0x4b, 0x03, 0x04)) return { tipo: DOCX };
  return { error: "Sube una foto (JPG, PNG, WEBP), un PDF o un Word (.docx)." };
}

/** Reduce las fotos grandes (máximo 1600 px) para que suban rápido desde el celular. */
export async function prepararImagen(f: File, tipo: string): Promise<Blob> {
  if (!tipo.startsWith("image/") || f.size < 600 * 1024) return f;
  try {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext("2d");
    if (!ctx) return f;
    ctx.drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
    const out: Blob | null = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
    return out && out.size < f.size ? out : f;
  } catch { return f; }
}

export type Preparado = { blob: Blob; tipo: string; nombre: string; ext: string };

/** Valida y deja listo un archivo. Devuelve un error en palabras simples si no sirve. */
export async function preparar(f: File): Promise<Preparado | { error: string }> {
  if (f.size === 0) return { error: `"${f.name}" está vacío.` };
  if (f.size > 40 * 1024 * 1024) return { error: `"${f.name}" pesa demasiado.` };
  const r = await tipoReal(f);
  if ("error" in r) return r;
  const blob = await prepararImagen(f, r.tipo);
  const tipo = blob === f ? r.tipo : "image/jpeg";
  if (blob.size > MAX_BYTES) return { error: `"${f.name}" pesa más de 10 MB.` };
  const base = f.name.replace(/\.[^.]+$/, "").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60) || "archivo";
  const ext = EXT[tipo];
  return { blob, tipo, nombre: `${base}.${ext}`, ext };
}

/** Sube un archivo a la carpeta privada y devuelve la ruta. */
export async function subirArchivo(sb: SupabaseClient, pacienteId: string, tareaId: string, p: Preparado): Promise<{ path: string } | { error: string }> {
  const rnd = Math.random().toString(36).slice(2, 8);
  const path = `${pacienteId}/${tareaId}/${Date.now()}-${rnd}.${p.ext}`;
  const up = await sb.storage.from("trabajos").upload(path, p.blob, { contentType: p.tipo, upsert: false });
  if (up.error) return { error: "No se pudo subir el archivo. Revisa tu conexión e intenta de nuevo." };
  return { path };
}

/** Enlace temporal (5 minutos) para ver o descargar. */
export async function enlace(sb: SupabaseClient, path: string, nombre?: string): Promise<string | null> {
  const { data, error } = await sb.storage.from("trabajos").createSignedUrl(path, 300, nombre ? { download: nombre } : undefined);
  return error || !data ? null : data.signedUrl;
}

export const tam = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1).replace(".0", "")} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const icono = (tipo: string) => (tipo.startsWith("image/") ? "image" : tipo === "application/pdf" ? "picture_as_pdf" : "description");
