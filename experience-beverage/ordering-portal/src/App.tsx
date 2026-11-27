import { useCallback, useEffect, useState } from "react";
import { ApiError, fetchDevice, fetchMenu, registerDevice, submitOrder } from "./api";
import { randomUUID } from "./uuid";
import { ConfirmScreen } from "./screens/ConfirmScreen";
import { MenuScreen } from "./screens/MenuScreen";
import { ReviewScreen } from "./screens/ReviewScreen";
import { SetupScreen } from "./screens/SetupScreen";
import type { Cart, Device, MenuItem, Order } from "./types";

const SUBMIT_KEY = "experience-beverage.submit";

type Phase =
  | { kind: "boot" }
  | { kind: "problem"; message: string }
  | { kind: "setup"; device: Device }
  | { kind: "menu"; device: Device; items: MenuItem[]; cart: Cart }
  | { kind: "review"; device: Device; items: MenuItem[]; cart: Cart; error?: string; submitting: boolean }
  | { kind: "confirm"; device: Device; order: Order };

function lines(items: MenuItem[], cart: Cart) {
  return items
    .filter((item) => (cart[item.id] ?? 0) > 0)
    .map((item) => ({ menuItemId: item.id, quantity: cart[item.id] }));
}

function submissionKey(body: string): string {
  const saved = sessionStorage.getItem(SUBMIT_KEY);
  if (saved) {
    const parsed = JSON.parse(saved) as { key: string; body: string };
    if (parsed.body === body) return parsed.key;
  }
  const key = randomUUID();
  sessionStorage.setItem(SUBMIT_KEY, JSON.stringify({ key, body }));
  return key;
}

export function App() {
  const [phase, setPhase] = useState<Phase>({ kind: "boot" });

  const refresh = useCallback(async () => {
    await registerDevice();
    const { device } = await fetchDevice();
    if (!device.isActive || !device.paired || !device.room) {
      setPhase({ kind: "setup", device });
      return;
    }
    const { items } = await fetchMenu();
    setPhase((current) => {
      if (current.kind === "review") return current;
      const cart = current.kind === "menu" ? current.cart : {};
      return { kind: "menu", device, items, cart };
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    refresh().catch((error: unknown) => {
      if (cancelled) return;
      const message = error instanceof Error ? error.message : "The tablet could not reach the service";
      setPhase({ kind: "problem", message });
    });
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  useEffect(() => {
    if (phase.kind !== "setup") return;
    const timer = window.setInterval(() => {
      refresh().catch(() => undefined);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [phase.kind, refresh]);

  function changeQuantity(id: string, quantity: number) {
    setPhase((current) => {
      if (current.kind !== "menu" && current.kind !== "review") return current;
      const next = Math.max(0, Math.min(20, quantity));
      const cart = { ...current.cart };
      if (next === 0) delete cart[id];
      else cart[id] = next;
      return { ...current, cart };
    });
  }

  async function sendOrder() {
    if (phase.kind !== "review") return;
    const payload = lines(phase.items, phase.cart);
    if (payload.length === 0) return;
    setPhase({ ...phase, submitting: true, error: undefined });
    try {
      const key = submissionKey(JSON.stringify(payload));
      const result = await submitOrder(key, payload);
      sessionStorage.removeItem(SUBMIT_KEY);
      setPhase({ kind: "confirm", device: phase.device, order: result.order });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "The order was not sent. Try again.";
      if (error instanceof ApiError && (error.code === "DEVICE_UNASSIGNED" || error.code === "DEVICE_INACTIVE")) {
        await refresh();
        return;
      }
      if (error instanceof ApiError && error.code === "ITEM_UNAVAILABLE") {
        const { items } = await fetchMenu();
        setPhase({ ...phase, items, submitting: false, error: message });
        return;
      }
      setPhase({ ...phase, submitting: false, error: message });
    }
  }

  const roomName = phase.kind === "boot" || phase.kind === "problem" || phase.kind === "setup"
    ? "Ordering"
    : phase.device.room?.name ?? "Ordering";
  const count = phase.kind === "menu" || phase.kind === "review"
    ? Object.values(phase.cart).reduce((sum, quantity) => sum + quantity, 0)
    : 0;

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <p className="brand">Experience Beverage</p>
          <p className="room">{roomName}</p>
        </div>
      </header>
      {phase.kind === "boot" && <p className="center-note">Opening the menu…</p>}
      {phase.kind === "problem" && (
        <div className="center-note">
          <h2>Cannot reach the service</h2>
          <p className="muted">{phase.message}</p>
          <button type="button" className="primary" onClick={() => refresh().catch((error: unknown) => setPhase({ kind: "problem", message: error instanceof Error ? error.message : "Still unavailable" }))}>
            Try again
          </button>
        </div>
      )}
      {phase.kind === "setup" && <SetupScreen device={phase.device} />}
      {phase.kind === "menu" && <main className="stage"><MenuScreen items={phase.items} cart={phase.cart} onChange={changeQuantity} /></main>}
      {phase.kind === "review" && (
        <main className="stage">
          <ReviewScreen
            items={phase.items}
            cart={phase.cart}
            error={phase.error}
            submitting={phase.submitting}
            onChange={changeQuantity}
            onBack={() => setPhase({ kind: "menu", device: phase.device, items: phase.items, cart: phase.cart })}
            onSubmit={() => void sendOrder()}
          />
        </main>
      )}
      {phase.kind === "confirm" && (
        <ConfirmScreen
          order={phase.order}
          onNew={() => {
            setPhase({ kind: "menu", device: phase.device, items: [], cart: {} });
            void refresh();
          }}
        />
      )}
      {phase.kind === "menu" && (
        <footer className="dock">
          <strong>{count === 0 ? "Nothing selected" : `${count} selected`}</strong>
          <button
            type="button"
            className="primary"
            disabled={count === 0}
            onClick={() => setPhase({ kind: "review", device: phase.device, items: phase.items, cart: phase.cart, submitting: false })}
          >
            Review order
          </button>
        </footer>
      )}
    </div>
  );
}
