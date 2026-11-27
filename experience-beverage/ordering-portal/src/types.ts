export type Room = {
  id: string;
  name: string;
  code: string;
};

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
  displayOrder: number;
};

export type OrderItem = {
  id: string;
  menuItemId: string | null;
  name: string;
  quantity: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  status: string;
  orderedAt: string;
  room: Room;
  device: { id: string; name: string };
  items: OrderItem[];
};

export type Cart = Record<string, number>;
