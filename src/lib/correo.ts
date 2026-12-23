import nodemailer from "nodemailer";

export const SITIO = process.env.NEXT_PUBLIC_SITE_URL || "https://centroconexionesvincorai.vercel.app";
export const correoListo = () => !!(process.env.MAIL_USER && process.env.MAIL_PASS);

export async function enviarCorreo(para: string, asunto: string, texto: string) {
  if (!correoListo()) throw new Error("El correo automático aún no está configurado.");
  const t = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } });
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#2F3A20;line-height:1.5;max-width:560px">${texto.split("\n").map((l) => (l.trim() ? `<p style="margin:0 0 12px">${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>` : "")).join("")}<p style="margin:18px 0 0;color:#5F6650;font-size:13px">Centro de Conexiones Vincorai · centroconexionesvincorai@gmail.com</p></div>`;
  await t.sendMail({ from: `Centro de Conexiones Vincorai <${process.env.MAIL_USER}>`, to: para, subject: asunto, text: texto, html });
}
