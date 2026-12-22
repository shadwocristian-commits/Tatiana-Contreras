"use client";
import { useState } from "react";
import { Icon } from "./Icons";

export default function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => (typeof window === "undefined" ? "" : window.location.href.split("#")[0]);
  const wa = () => `https://wa.me/?text=${encodeURIComponent(`${title}: ${url()}`)}`;
  async function copy() {
    try { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* sin portapapeles */ }
  }
  return (
    <span className="share">
      <a className="btn" href="#" onClick={(e) => { e.preventDefault(); window.open(wa(), "_blank", "noopener"); }} rel="noopener"><Icon n="share" />WhatsApp</a>
      <button type="button" className="btn" onClick={copy}><Icon n={copied ? "check" : "link"} />{copied ? "Enlace copiado" : "Copiar enlace"}</button>
    </span>
  );
}
