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
};

export type FleetDriver = {
  id: string;
  name: string;
  status: "active" | "inactive";
};

export type VehicleAssignment = {
  id: string;
  vehicle_id: string;
  driver_id: string | null;
  driver_name: string;
  started_at: string;
  ended_at: string | null;
  note: string | null;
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
};
