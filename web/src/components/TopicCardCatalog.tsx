import ArtCard from "@/components/ArtCard";

export type TopicCatalogItem = { slot: string; title: string; description: string; ratio: "banner" | "card" };

const ratioClass = { banner: "aspect-[16/9]", card: "aspect-[8/5]" } as const;

export default function TopicCardCatalog({ items, title = "주제별 그림카드" }: { items: readonly TopicCatalogItem[]; title?: string }) {
  return (
    <section className="grid gap-3 rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)] sm:p-5" aria-labelledby="topic-catalog-title">
      <div><h2 id="topic-catalog-title" className="text-lg font-extrabold">{title}</h2><p className="text-sm text-muted">그림을 넣을 자리와 오늘의 관찰 흐름을 먼저 준비했어요.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => <article key={item.slot} className="grid overflow-hidden rounded-[22px] border border-[#f1e6d8] bg-[#fff8ee]">
          <ArtCard slot={item.slot} alt={item.title} fit="cover" zoomable className={`${ratioClass[item.ratio]} w-full`} />
          <div className="grid gap-1 p-3.5"><h3 className="font-bold">{item.title}</h3><p className="text-sm leading-relaxed text-muted">{item.description}</p></div>
        </article>)}
      </div>
    </section>
  );
}
