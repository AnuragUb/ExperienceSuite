import { useEffect, useState, type FormEvent } from "react";
import { ApiError, createMenuItem, fetchDevices, fetchMenu, fetchRooms, updateDevice, updateMenuItem } from "../api";
import type { Device, MenuItem, Room } from "../types";

type DeviceDraft = { deviceName: string; roomId: string; isActive: boolean };

export function SettingsScreen({ revision }: { revision: number }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DeviceDraft>>({});
  const [items, setItems] = useState<MenuItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetchRooms(), fetchDevices(), fetchMenu()])
      .then(([roomResult, deviceResult, menuResult]) => {
        setRooms(roomResult.rooms);
        setDevices(deviceResult.devices);
        setDrafts(Object.fromEntries(deviceResult.devices.map((device) => [device.id, {
          deviceName: device.deviceName,
          roomId: device.room?.id ?? "",
          isActive: device.isActive,
        }])));
        setItems(menuResult.items);
      })
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not load settings"));
  }, [revision]);

  async function saveDevice(device: Device) {
    const draft = drafts[device.id];
    setError("");
    try {
      const result = await updateDevice(device.id, {
        deviceName: draft.deviceName.trim(),
        roomId: draft.roomId || null,
        isActive: draft.isActive,
      });
      setDevices((current) => current.map((item) => (item.id === device.id ? result.device : item)));
      setMessage(`Saved ${result.device.deviceName}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the tablet");
    }
  }

  async function addItem(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const result = await createMenuItem({ name, description, displayOrder: items.length + 1 });
      setItems((current) => [...current, result.item]);
      setName("");
      setDescription("");
      setMessage(`Added ${result.item.name}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not add the beverage");
    }
  }

  async function saveItem(item: MenuItem) {
    setError("");
    try {
      const result = await updateMenuItem(item.id, {
        name: item.name,
        description: item.description,
        isAvailable: item.isAvailable,
        displayOrder: item.displayOrder,
      });
      setItems((current) => current.map((entry) => (entry.id === item.id ? result.item : entry)));
      setMessage(`Saved ${result.item.name}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the beverage");
    }
  }

  return (
    <div className="settings-grid">
      <section className="card block">
        <h2>Tablets</h2>
        <p className="muted">Assign each tablet code to its meeting room. Ordering stays closed until that is done.</p>
        {message && <div className="banner">{message}</div>}
        {error && <div className="error">{error}</div>}
        {devices.length === 0 && <p>No tablet has opened the ordering page yet.</p>}
        {devices.map((device) => {
          const draft = drafts[device.id];
          if (!draft) return null;
          return (
            <div className="editor" key={device.id}>
              <strong>{device.deviceIdentifier.slice(0, 8).toUpperCase()}</strong>
              <label>
                Name
                <input
                  value={draft.deviceName}
                  onChange={(event) => setDrafts({ ...drafts, [device.id]: { ...draft, deviceName: event.target.value } })}
                />
              </label>
              <label>
                Room
                <select
                  value={draft.roomId}
                  onChange={(event) => setDrafts({ ...drafts, [device.id]: { ...draft, roomId: event.target.value } })}
                >
                  <option value="">Unassigned</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>{room.name}</option>
                  ))}
                </select>
              </label>
              <label className="row">
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(event) => setDrafts({ ...drafts, [device.id]: { ...draft, isActive: event.target.checked } })}
                />
                Active
              </label>
              <button type="button" className="primary" onClick={() => void saveDevice(device)}>Save tablet</button>
            </div>
          );
        })}
      </section>
      <section className="card block">
        <h2>Menu</h2>
        <form className="stack" onSubmit={(event) => void addItem(event)}>
          <input placeholder="Beverage name" value={name} onChange={(event) => setName(event.target.value)} />
          <input placeholder="Short description" value={description} onChange={(event) => setDescription(event.target.value)} />
          <button className="primary" type="submit" disabled={name.trim().length === 0}>Add beverage</button>
        </form>
        {items.map((item) => (
          <div className="editor" key={item.id}>
            <input value={item.name} onChange={(event) => setItems(items.map((entry) => entry.id === item.id ? { ...entry, name: event.target.value } : entry))} />
            <input value={item.description ?? ""} onChange={(event) => setItems(items.map((entry) => entry.id === item.id ? { ...entry, description: event.target.value } : entry))} />
            <label>
              Display order
              <input
                type="number"
                value={item.displayOrder}
                onChange={(event) => setItems(items.map((entry) => entry.id === item.id ? { ...entry, displayOrder: Number(event.target.value) } : entry))}
              />
            </label>
            <label className="row">
              <input
                type="checkbox"
                checked={item.isAvailable}
                onChange={(event) => setItems(items.map((entry) => entry.id === item.id ? { ...entry, isAvailable: event.target.checked } : entry))}
              />
              Available on tablets
            </label>
            <button type="button" className="secondary" onClick={() => void saveItem(item)}>Save beverage</button>
          </div>
        ))}
      </section>
    </div>
  );
}
