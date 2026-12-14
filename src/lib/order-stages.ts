// Some servers expose rider arrival aliases in status. When riderStatus
// is separate, the store's own status still controls its kitchen actions.
export const readyStatuses = [
  "ready", "arriving_pickup", "arriving_at_pickup", "arrived_pickup", "arrived_at_pickup",
];

export const orderRank: Record<string, number> = {
  pending: 0, accepted: 1, confirmed: 1, preparing: 1,
  ...Object.fromEntries(readyStatuses.map((status) => [status, 2])),
  picked_up: 3, on_the_way: 4, delivering: 4, arrived_customer: 4, arrived_at_customer: 4, delivered: 5,
};
