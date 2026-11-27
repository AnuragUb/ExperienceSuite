export type Room = { id: string; name: string; code: string };

export type Device = {
  id: string;
  deviceIdentifier: string;
  deviceName: string;
  isActive: boolean;
  room: Room | null;
  paired: boolean;
};

export type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  isAvailable: boolean;
  displayOrder: number;
};

export type OrderStatus = "new" | "preparing" | "delivered" | "cancelled";

export type Order = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  orderedAt: string;
  room: Room;
  device: { id: string; name: string };
  items: { id: string; menuItemId: string | null; name: string; quantity: number }[];
};
