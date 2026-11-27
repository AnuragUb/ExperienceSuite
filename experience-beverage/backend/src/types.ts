export type OrderStatus = "new" | "preparing" | "delivered" | "cancelled";

export type RoomDto = {
  id: string;
  name: string;
  code: string;
};

export type DeviceDto = {
  id: string;
  deviceIdentifier: string;
  deviceName: string;
  isActive: boolean;
  room: RoomDto | null;
  paired: boolean;
};

export type DeviceContext = DeviceDto & {
  roomIsActive: boolean;
};

export type MenuDto = {
  id: string;
  name: string;
  description: string | null;
  isAvailable: boolean;
  displayOrder: number;
};

export type PublicMenuItem = {
  id: string;
  name: string;
  description: string | null;
  displayOrder: number;
};

export type OrderItemDto = {
  id: string;
  menuItemId: string | null;
  name: string;
  quantity: number;
};

export type OrderDto = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  orderedAt: string;
  room: RoomDto;
  device: { id: string; name: string };
  items: OrderItemDto[];
};

export type Db = import("pg").Pool | import("pg").PoolClient;
