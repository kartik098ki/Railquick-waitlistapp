export type AppScreen =
  | 'splash'
  | 'login'
  | 'pnr_entry'
  | 'live_status'
  | 'store_home'
  | 'store_closed'
  | 'coming_soon'
  | 'contact';

export type StoreTab = 'home' | 'orders' | 'categories';
export type StoreVertical = 'essentials' | 'cafe';
export type AppTheme = 'light' | 'dark';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  phone?: string | null;
}

export interface StoreSettings {
  station_code: string;
  station_name: string;
  is_open: boolean;
  closed_message: string;
  open_hours: string;
  min_free_delivery: number;
  delivery_fee: number;
}

export interface PublicConfig {
  instagram_url: string;
  support_email: string;
  support_phone: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  icon_name: string;
  sort_order: number;
  mode?: StoreVertical;
}

export interface ProductItem {
  id: string;
  category_id: string;
  mode?: StoreVertical;
  is_veg?: boolean;
  name: string;
  brand: string;
  unit: string;
  price: number;
  mrp: number;
  discount_label: string | null;
  rating: number;
  rating_count: number;
  delivery_eta: string;
  image_url: string;
  description: string;
  in_stock: boolean;
  is_featured: boolean;
  sort_order: number;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
  preferences?: string[];
  note?: string;
}

export interface ServiceabilityInfo {
  isAnvtOnRoute: boolean;
  isArrivingAtAnvt: boolean;
  reason: string;
  anvtStopDetails: {
    stnCode: string;
    stnName: string;
    arrival: string;
    departure: string;
    halt: string;
  } | null;
  anvtStatus: 'upcoming' | 'current' | 'passed' | 'scheduled';
}

export interface RouteStation {
  stnCode: string;
  stnName: string;
  arrival: string;
  departure: string;
  halt: string;
  day?: string;
  platform?: string | number;
}

export interface LiveTimelinePoint {
  type?: 'stoppage' | 'intermediate';
  status?: 'passed' | 'current' | 'upcoming';
  stationCode: string;
  stationName: string;
  stationNameHindi?: string;
  platform?: string;
  distanceKm?: string;
  arrival?: { scheduled?: string; actual?: string; delay?: string };
  departure?: { scheduled?: string; actual?: string; delay?: string };
}

export interface CoachPositionItem {
  type: string;
  number: string;
  position: string | number;
  coachClass?: string;
  coachType?: string;
  variant?: string;
  coachNo?: string;
  operatedBy?: string;
}

export interface JourneyContext {
  sourceType: 'pnr' | 'live_status';
  pnr?: string;
  trainNumber: string;
  trainName: string;
  coach: string;
  seatNumber: string;
  travelClass?: string;
  dateOfJourney?: string;
  formattedDate: string;
  boardingCode?: string;
  boardingName?: string;
  originCode?: string;
  originName?: string;
  destinationCode?: string;
  destinationName?: string;
  chartStatus?: string;
  statusNote?: string;
  lastUpdate?: string;
  currentStationCode?: string;
  progressPercent?: number;
  timeline?: LiveTimelinePoint[];
  routeStations?: RouteStation[];
  coachPosition?: CoachPositionItem[] | null;
  serviceability: ServiceabilityInfo;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  pnr_number: string | null;
  train_number: string;
  train_name: string;
  coach: string;
  seat_number: string;
  station_code: string;
  station_name: string;
  items: Array<{
    id: string;
    name: string;
    unit: string;
    price: number;
    quantity: number;
    image_url: string;
    mode?: StoreVertical;
    preferences?: string[];
    note?: string;
  }>;
  item_total: number;
  delivery_fee: number;
  grand_total: number;
  payment_method: string;
  status: string;
  created_at: string;
}
