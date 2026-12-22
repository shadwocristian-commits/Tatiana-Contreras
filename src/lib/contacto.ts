export const CONTACTO = {
  telefono: "943 392 774",
  tel: "tel:+51943392774",
  wa: "https://wa.me/51943392774?text=" + encodeURIComponent("Hola, quisiera información sobre los materiales de Vincorai."),
  correo: "centroconexionesvincorai@gmail.com",
  intro: "Síguenos para conocer más sobre nuestro trabajo, novedades y actividades. ¡Queremos conectar con ustedes!",
  redes: [
    { id: "ig", nombre: "Instagram", usuario: "@centrovincorai", href: "https://www.instagram.com/centrovincorai" },
    { id: "fb", nombre: "Facebook", usuario: "Centro de Conexiones Vincoraí", href: "https://www.facebook.com/share/1G3pj1WVcJ/" },
    { id: "tt", nombre: "TikTok", usuario: "@centro.vincorai", href: "https://www.tiktok.com/@centro.vincorai" },
  ],
} as const;
