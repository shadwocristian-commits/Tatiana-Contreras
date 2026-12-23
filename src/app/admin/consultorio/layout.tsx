import ConsTabs from "@/components/ConsTabs";

export const metadata = { title: "Consultorio" };

export default function ConsultorioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="adm-top"><h1>Consultorio</h1></div>
      <ConsTabs />
      {children}
    </>
  );
}
