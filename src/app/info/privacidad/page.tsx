import LegalLayout, { type Sec } from "@/components/LegalLayout";

export const metadata = { title: "Política de privacidad" };

const secs: Sec[] = [
  { id: "datos", title: "Datos que recopilamos", body: <p>Nombre y apellidos, correo electrónico, los materiales que obtienes y tus opiniones. Si presentas una hoja en el Libro de Reclamaciones, también el documento de identidad, teléfono y domicilio que indiques. Cuando se habiliten las entregas, podremos pedirte DNI, fecha de nacimiento, teléfono y dirección para gestionar tu pedido. Te pedimos no incluir datos de salud en comentarios ni reclamos.</p> },
  { id: "salud", title: "Consultorio y datos de salud", body: <><p>Si tu hijo o hija recibe atención con Tatiana Contreras Jacovi, el Consultorio guarda sus datos de salud: notas de sesión, metas, tareas, asistencia y pagos. Esto solo ocurre con la autorización expresa de su madre, padre o apoderado, que se da al entrar a Mi espacio y se guarda con fecha y hora.</p><p>Las notas privadas de la psicóloga las ve solo ella. La familia ve únicamente lo que la psicóloga decide publicar. Puedes retirar tu autorización cuando quieras escribiendo al correo de contacto.</p></> },
  { id: "uso", title: "Para qué los usamos", body: <p>Para crear tu cuenta, permitirte descargar tus materiales, mostrar tus opiniones y comunicarnos contigo sobre tu cuenta. En el Consultorio, los datos de salud se usan solo para el seguimiento terapéutico y para comunicarnos con la familia sobre sesiones, tareas y pagos, por los medios que la familia aceptó. No los usamos para perfilarte ni los vendemos.</p> },
  { id: "marco", title: "Marco legal", body: <p>Tratamos tus datos conforme a la Ley N.º 29733, Ley de Protección de Datos Personales del Perú, y su reglamento. La información de salud es un dato sensible: la tratamos solo con el consentimiento expreso del titular o, en el caso de menores, de su madre, padre o apoderado legal.</p> },
  { id: "terceros", title: "Con quién se comparten", body: <p>Usamos proveedores de infraestructura (Supabase, Vercel, Cloudflare Turnstile) que procesan datos únicamente para operar el sitio. Podría realizarse transferencia a servidores fuera del Perú con las garantías que exige la ley. Para enviar avisos usamos Gmail, y solo si la familia aceptó recibirlos. No compartimos datos de salud con terceros distintos de estos proveedores.</p> },
  { id: "conserv", title: "Cuánto tiempo los conservamos", body: <p>Conservamos los datos de tu cuenta mientras esté activa. Las hojas del Libro de Reclamaciones se guardan por el plazo que exige la normativa de protección al consumidor. Puedes pedir la eliminación de tu cuenta escribiéndonos. Los datos de salud del Consultorio se conservan mientras dure el acompañamiento y, después del alta, por el plazo indicado en el consentimiento; luego se eliminan o se anonimizan.</p> },
  { id: "menores", title: "Menores de edad", body: <p>Las cuentas del sitio son para personas mayores de 18 años. Si detectamos una cuenta de un menor, la eliminaremos. Los datos de los niños y niñas atendidos en el Consultorio los gestiona su madre, padre o apoderado desde su propia cuenta.</p> },
  { id: "derechos", title: "Tus derechos", body: <p>Puedes solicitar acceso, rectificación, cancelación u oposición escribiéndonos al correo de contacto de la tienda. También puedes acudir a la Autoridad Nacional de Protección de Datos Personales.</p> },
  { id: "seguridad", title: "Seguridad", body: <p>Los archivos se entregan mediante enlaces temporales, las contraseñas se almacenan cifradas y usamos verificación de seguridad contra abusos.</p> },
  { id: "cookies", title: "Cookies", body: <p>Usamos únicamente las cookies necesarias para mantener tu sesión iniciada.</p> },
];

export default function Privacidad() {
  return <LegalLayout title="Política de privacidad" secs={secs} updated="diciembre de 2026" />;
}
