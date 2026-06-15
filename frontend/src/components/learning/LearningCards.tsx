import type { LearningCard } from "../../types/concept";

interface LearningCardsProps {
  cards: LearningCard[];
}

export function LearningCards({ cards }: LearningCardsProps) {
  return (
    <section className="side-panel learning-panel" aria-label="学习卡片">
      <div className="compact-heading">
        <p className="eyebrow">学习卡片</p>
        <h2>下一步概念</h2>
      </div>
      <div className="learning-list">
        {cards.map((card) => (
          <article key={card.id} className="learning-card">
            <h3>{card.concept}</h3>
            <p>{card.beginnerTake}</p>
            <span>{card.whyItMatters}</span>
            <button type="button">{card.nextQuestion}</button>
          </article>
        ))}
      </div>
    </section>
  );
}
