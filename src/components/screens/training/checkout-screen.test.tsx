import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkoutKey } from "@/components/training/checkout-storage";
import { de } from "@/i18n/de";
import { CheckoutScreen } from "./checkout-screen";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const t = de.training.checkouts;
const show = () => render(<CheckoutScreen playerId="p1" texts={de.training} game={de.game} />);
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const seed = (target: number, next: number) =>
  localStorage.setItem(checkoutKey("p1"), JSON.stringify({ training: { targets: [target, next], rounds: [] }, ended: false }));

beforeEach(() => {
  localStorage.clear();
  push.mockReset();
});

describe("CheckoutScreen", () => {
  it("starts a training when the device has none", () => {
    show();
    expect(screen.getByText(t.made.replace("{made}", "0").replace("{n}", "0"))).toBeVisible();
    expect(localStorage.getItem(checkoutKey("p1"))).not.toBeNull();
  });

  it("a checkout counts, says so and shows the next finish; it survives a reload", async () => {
    seed(40, 32);
    const { unmount } = show();
    await press(de.game.double);
    await press("20");
    const counter = t.made.replace("{made}", "1").replace("{n}", "1");
    expect(screen.getByText(counter)).toBeVisible();
    expect(screen.getByText(`${t.successOne} · ${t.hint.replace("{route}", "D16")}`)).toBeVisible();
    unmount();
    show();
    expect(screen.getByText(counter)).toBeVisible();
    expect(screen.getByLabelText(`${t.rest} 32`)).toBeVisible();
  });

  it("quitting asks, shows the summary, and Done leaves without starting a new one", async () => {
    seed(40, 32);
    show();
    await press(t.quit);
    await press(t.quitConfirm);
    expect(screen.getByRole("heading", { name: t.summary })).toBeVisible();
    await press(de.training.done);
    expect(push).toHaveBeenCalledWith("/training");
    expect(localStorage.getItem(checkoutKey("p1"))).toBeNull();
  });
});
