import type { Device } from "../types";
import { shortCode } from "../device";

export function SetupScreen({ device }: { device: Device }) {
  const waiting = device.isActive;
  return (
    <section className="setup">
      <div className="panel">
        <p className="eyebrow">{waiting ? "Waiting for assignment" : "Tablet disabled"}</p>
        <h2>{waiting ? "This tablet is not on a room yet" : "Ordering is turned off for this tablet"}</h2>
        <p className="muted">
          {waiting
            ? "Ask the receiving desk to assign this tablet. The menu will open on its own once a room is set."
            : "Ask the receiving desk to enable this tablet before taking orders."}
        </p>
        <p className="muted">Tablet code</p>
        <p className="code">{shortCode(device.deviceIdentifier)}</p>
        <p className="muted">{device.deviceName}</p>
      </div>
    </section>
  );
}
