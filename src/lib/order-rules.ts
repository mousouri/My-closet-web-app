/** Orders that are finished (delivered, paid or cancelled) may be deleted by an admin. */
export function canDeleteOrder(o: { status: string; paymentStatus: string }) {
  return o.status === "delivered" || o.status === "cancelled" || o.paymentStatus === "paid";
}
