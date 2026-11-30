import '../orders/orders.css';

export function OrderCardSkeleton() {
  return (
    <div className="order-card order-card--skeleton" aria-hidden="true">
      <div className="order-card__header">
        <div className="order-card__skeleton order-card__skeleton--title" />
        <div className="order-card__skeleton order-card__skeleton--status" />
      </div>

      <div className="order-card__skeleton order-card__skeleton--date" />
      <div className="order-card__skeleton order-card__skeleton--details" />
      <div className="order-card__skeleton order-card__skeleton--progress" />

      <div className="order-card__footer">
        <div className="order-card__skeleton order-card__skeleton--button" />
      </div>
    </div>
  );
}
