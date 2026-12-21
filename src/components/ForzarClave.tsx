"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

// Cuentas creadas por la administradora: al primer ingreso deben elegir su propia clave.
export default function ForzarClave() {
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (!path.startsWith("/cuenta/nueva-clave") && !path.startsWith("/auth")) router.replace("/cuenta/nueva-clave?primera=1");
  }, [path, router]);
  return null;
}
