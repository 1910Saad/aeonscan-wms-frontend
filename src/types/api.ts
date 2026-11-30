export type UserRole = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN'

export interface AuthUser {
  id: number
  username: string
  role: UserRole
  is_active?: boolean
  date_joined?: string
}

export interface TokenPair {
  access: string
  refresh: string
  user: AuthUser
}

export interface Pallet {
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  created_at: string
}

export interface WarehouseLocation {
  code: string
  row: number
  column: string
  is_transfer_point: boolean
  pallet: Pallet | null
}

export interface WarehouseMapResponse {
  locations: WarehouseLocation[]
}

export interface WarehouseStats {
  occupied_locations: number
  free_locations: number
  occupancy_percentage: number
}

export interface Shuttle {
  identifier: string
  status: 'IDLE' | 'MOVING' | 'MAINTENANCE' | string
  battery_percentage: number
}

export interface OccupancyHistory {
  date: string
  occupied_count: number
  free_count: number
}

export interface LoadPalletPayload {
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location_code: string
}

export interface ManagedUser {
  id: number
  username: string
  role: UserRole
  is_active: boolean
  date_joined?: string
}

export interface ApiErrorResponse {
  detail?: string
  [field: string]: unknown
}
