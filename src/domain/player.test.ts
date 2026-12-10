import { describe, expect, it } from "vitest";
import { GUEST_LIFETIME_MS, isGuest, isListed, sortForSelection, type Player } from "./player";

const H = 60 * 60 * 1000;

describe("player guests (E12)", () => {
  it("a regular player is always listed and no guest", () => {
    expect(isListed({ guestUntil: null }, 0)).toBe(true);
    expect(isListed({ guestUntil: null }, Number.MAX_SAFE_INTEGER)).toBe(true);
    expect(isGuest({ guestUntil: null })).toBe(false);
  });
  it("a guest is listed until guestUntil and gone right after", () => {
    const guest = { guestUntil: 1000 + H };
    expect(isGuest(guest)).toBe(true);
    expect(isListed(guest, 1000)).toBe(true);
    expect(isListed(guest, 1000 + H - 1)).toBe(true);
    expect(isListed(guest, 1000 + H)).toBe(false);
    expect(isListed(guest, 1000 + H + 1)).toBe(false);
  });
  it("guests live 24 hours", () => {
    expect(GUEST_LIFETIME_MS).toBe(24 * H);
  });
});

describe("player selection order", () => {
  const player = (name: string, guestUntil: number | null = null): Player => ({
    id: name,
    name,
    createdAt: 0,
    guestUntil,
    hasLogin: false,
    isAdmin: false,
    deletedAt: null,
  });
  const names = (players: Player[]) => players.map((p) => p.name);

  it("puts the own player first, then regular players by name, then guests by name", () => {
    const players = [player("Zoe"), player("Ben", H), player("Mia"), player("Anna", H), player("Carl")];
    expect(names(sortForSelection(players, "Mia"))).toEqual(["Mia", "Carl", "Zoe", "Anna", "Ben"]);
  });
  it("ignores case and sorts umlauts as in German", () => {
    const players = [player("Zoe"), player("Özil"), player("anna"), player("Paul")];
    expect(names(sortForSelection(players, ""))).toEqual(["anna", "Özil", "Paul", "Zoe"]);
  });
  it("does not change the given list", () => {
    const players = [player("Zoe"), player("Anna")];
    sortForSelection(players, "");
    expect(names(players)).toEqual(["Zoe", "Anna"]);
  });
});
