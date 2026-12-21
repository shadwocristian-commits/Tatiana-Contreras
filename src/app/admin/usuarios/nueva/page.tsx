import Link from "next/link";
import NuevaCuenta from "@/components/NuevaCuenta";

export const metadata = { title: "Crear cuenta" };

export default function Nueva() {
  return (
    <>
      <div className="adm-top"><h1>Nueva cuenta</h1><Link className="btn" href="/admin/usuarios">← Volver a usuarios</Link></div>
      <NuevaCuenta />
    </>
  );
}
