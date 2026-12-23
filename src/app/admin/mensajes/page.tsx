import { createClient } from "@/lib/supabase/server";
import MensajesAdmin, { type Msg } from "@/components/MensajesAdmin";

export default async function Mensajes() {
  const sb = await createClient();
  const { data, error } = await sb.from("mensajes").select("*").order("created_at", { ascending: false }).limit(300);
  return (
    <>
      <div className="adm-top"><h1>Mensajes</h1></div>
      {error ? <div className="adm-c"><p style={{ margin: 0 }}>La tabla de mensajes aún no está creada en la base de datos.</p></div> : <MensajesAdmin rows={(data ?? []) as Msg[]} />}
    </>
  );
}
