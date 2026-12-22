export type Area = "clinica" | "educativa";
export type Audience = "publico" | "familia";
export type Section = "terapia" | "sombra";

export type Product = {
  id: string;
  slug: string;
  title: string;
  description: string;
  includes: string[];
  how_to_use: string[];
  area: Area;
  age_range: string | null;
  format: string;
  price_cents: number;
  currency: string;
  is_free: boolean;
  is_sample: boolean;
  cover_url: string | null;
  gallery?: string[] | null;
  gallery_alt?: string[] | null;
  status?: "publicado" | "borrador" | "agotado" | "archivado";
  rating_avg: number;
  rating_count: number;
  file_path: string | null;
  audience?: Audience;
  section?: Section;
  shadow_area_id?: string | null;
  category_id?: string | null;
};

export type Review = {
  id: string;
  author_name: string | null;
  rating: number;
  comment: string;
  admin_reply: string | null;
  created_at: string;
};

export type Category = { slug: string; name: string; area?: Area | null };

export const AREA_LABEL: Record<Area, string> = { clinica: "Clínica", educativa: "Educativa" };

export type ShadowArea = { id: string; slug: string; name: string; blurb: string; icon: string; tone: string };
export const AUDIENCE_LABEL: Record<Audience, string> = { publico: "Público en general", familia: "Solo familias" };
export type AccountType = "familia" | "publico";
export const ACCOUNT_LABEL: Record<string, string> = { admin: "Administración", familia: "Familia", publico: "Público en general" };
