export type AppRole = "manager" | "driver";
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

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Profile = {
  id: string;
  username: string;
  full_name: string;
  role: AppRole;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
};

export type Vehicle = {
  id: string;
  plate: string;
  name: string | null;
  vehicle_type: string | null;
  status: VehicleStatus;
  odometer_km: number | null;
  created_at: string;
  updated_at: string;
};

export type VehicleAssignment = {
  id: string;
  vehicle_id: string;
  driver_id: string;
  assigned_by: string;
  started_at: string;
  ended_at: string | null;
  note: string | null;
};

export type VehicleExpense = {
  id: string;
  vehicle_id: string;
  created_by: string;
  category: ExpenseCategory;
  expense_date: string;
  amount_vnd: number;
  odometer_km: number | null;
  description: string;
  due_date: string | null;
  created_at: string;
};

export type PublicVehicle = Pick<
  Vehicle,
  "plate" | "name" | "vehicle_type" | "status" | "odometer_km"
> & { driver_name: string | null };

export type PublicAssignment = Pick<
  VehicleAssignment,
  "started_at" | "ended_at" | "note"
> & { plate: string; driver_name: string };

export type PublicExpense = Pick<
  VehicleExpense,
  | "category"
  | "expense_date"
  | "amount_vnd"
  | "odometer_km"
  | "description"
  | "due_date"
> & { plate: string; created_by_name: string };

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        Profile,
        Omit<Profile, "created_at"> & { created_at?: string },
        Partial<Omit<Profile, "id" | "created_at">>
      >;
      vehicles: Table<
        Vehicle,
        Omit<Vehicle, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        },
        Partial<Omit<Vehicle, "id" | "created_at">>
      >;
      vehicle_assignments: Table<
        VehicleAssignment,
        Omit<VehicleAssignment, "id" | "started_at" | "ended_at" | "note"> & {
          id?: string;
          started_at?: string;
          ended_at?: string | null;
          note?: string | null;
        },
        Partial<Omit<VehicleAssignment, "id">>
      >;
      vehicle_expenses: Table<
        VehicleExpense,
        Omit<VehicleExpense, "id" | "created_at" | "odometer_km" | "due_date"> & {
          id?: string;
          created_at?: string;
          odometer_km?: number | null;
          due_date?: string | null;
        },
        Partial<Omit<VehicleExpense, "id" | "created_at">>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      assign_vehicle: {
        Args: { p_vehicle_id: string; p_driver_id: string | null };
        Returns: string | null;
      };
      mark_password_changed: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      is_manager: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      get_public_vehicles: {
        Args: Record<string, never>;
        Returns: PublicVehicle[];
      };
      get_public_assignments: {
        Args: Record<string, never>;
        Returns: PublicAssignment[];
      };
      get_public_expenses: {
        Args: Record<string, never>;
        Returns: PublicExpense[];
      };
    };
    Enums: {
      app_role: AppRole;
      vehicle_status: VehicleStatus;
      expense_category: ExpenseCategory;
    };
    CompositeTypes: Record<string, never>;
  };
};
