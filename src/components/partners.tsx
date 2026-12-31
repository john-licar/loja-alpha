import { prisma } from "@/lib/db";
import { isExample } from "@/lib/empresas";

/** Principais parceiras, acima do rodapé: as 6 primeiras empresas com logo, na ordem do painel. */
export async function Partners({ storeName }: { storeName: string }) {
  const all = await prisma.company.findMany({
    where: { active: true, logo: { not: "" } },
    select: { id: true, name: true, logo: true, link: true },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  });
  const items = all.filter((c) => !isExample(c.name)).slice(0, 6);
  if (!items.length) return null;

  return (
    <section className="partners" aria-labelledby="partners-title">
      <div className="wrap partners-in">
        <div>
          <p className="partners-tag">Parcerias e projetos</p>
          <h2 id="partners-title">
            Quem escolhe a {storeName} faz a marca <em>aparecer.</em>
          </h2>
          <p className="partners-text">Projetos desenvolvidos para empresas que valorizam presença, acabamento e comunicação eficiente.</p>
        </div>
        <ul>
          {items.map((c) => {
            // eslint-disable-next-line @next/next/no-img-element
            const logo = <img src={c.logo} alt={c.name} loading="lazy" />;
            return <li key={c.id}>{c.link ? <a href={c.link} target="_blank" rel="noopener">{logo}</a> : <span>{logo}</span>}</li>;
          })}
        </ul>
      </div>
    </section>
  );
}
