export type VehicleStatus = "unknown" | "active" | "maintenance" | "inactive";
export type ExpenseCategory =
  | "fuel"
  | "charge"
  | "battery_rental"
  | "maintenance"
  | "parts"
  | "insurance"
  | "inspection"
  | "road_fee"
  | "other";

export type Vehicle = {
  id: string;
  plate: string;
  name: string | null;
  vehicle_type: string | null;
  status: VehicleStatus;
  odometer_km: number | null;
  image_url: string | null;
  traccar_unique_id: string | null;
};

export type FleetDriver = {
  id: string;
  name: string;
  status: "active" | "inactive";
  image_url: string | null;
};

export type VehicleAssignment = {
  id: string;
  vehicle_id: string;
  driver_id: string | null;
  driver_name: string;
  started_at: string;
  ended_at: string | null;
  note: string | null;
  scheduled_date: string | null;
  route_origin: string | null;
  route_destination: string | null;
};

export type VehicleExpense = {
  id: string;
  vehicle_id: string;
  created_by_name: string;
  category: ExpenseCategory;
  expense_date: string;
  amount_vnd: number;
  odometer_km: number | null;
  description: string;
  due_date: string | null;
  created_at: string;
};

export type FleetData = {
  vehicles: Vehicle[];
  drivers: FleetDriver[];
  assignments: VehicleAssignment[];
  expenses: VehicleExpense[];
  revenues: FleetRevenue[];
};

export type FleetRevenue = {
  id: string;
  vehicle_id: string;
  revenue_date: string;
  amount_vnd: number;
  tax_rate_percent: number;
  description: string;
  created_at: string;
};
