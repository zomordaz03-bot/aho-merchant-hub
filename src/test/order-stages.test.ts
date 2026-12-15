import { expect, it } from "vitest";
import { orderRank, readyStatuses } from "../lib/order-stages";

it("keeps pickup arrivals visible in the kitchen and eligible for handover", () => {
  for (const status of ["ready", "arriving_pickup", "arriving_at_pickup", "arrived_pickup", "arrived_at_pickup"]) {
    expect(readyStatuses).toContain(status);
    expect(orderRank[status]).toBe(2);
  }
});

it("does not reopen kitchen actions after pickup or cancellation", () => {
  for (const status of ["picked_up", "on_the_way", "arrived_at_customer", "delivered", "cancelled", "rejected"]) {
    expect(readyStatuses).not.toContain(status);
  }
  expect(orderRank["arrived_at_customer"]).toBe(4);
  expect(orderRank["delivered"]).toBe(5);
  expect(orderRank["preparing"]).toBe(1);
});
