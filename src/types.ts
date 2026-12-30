export type UserRole = 'buyer' | 'dealer' | 'operator';

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'processing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'buyer_reported' | 'dealer_confirmed' | 'disputed';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'needs_info';

export interface Profile {
  id: string;
  full_name: string | null;
  phone?: string | null;
  role: UserRole;
}

export interface CategoryRow {
  id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
}

export interface DealerRow {
  id: string;
  user_id: string;
  shop_name: string;
  town: string;
  phone?: string | null;
  whatsapp?: string | null;
  payment_instructions?: string | null;
  membership_status?: 'active' | 'grace' | 'expired' | 'suspended';
  is_active?: boolean;
}

export interface Product {
  id: string;
  name: string;
  part_number?: string | null;
  condition: string;
  quality?: string | null;
  price: number;
  fits?: string | null;
  image_url?: string | null;
  dealer_id: string;
  dealer_name?: string | null;
  town?: string | null;
  payment_instructions?: string | null;
  category_id?: string | null;
  category_name?: string | null;
  quantity_available?: number;
  is_active?: boolean;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface DealerApplicationRow {
  id: string;
  user_id: string;
  shop_name: string;
  town: string;
  phone: string;
  status: ApplicationStatus;
  reviewer_note?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface OrderRow {
  id: string;
  order_number: string;
  dealer_id: string;
  dealer_name?: string | null;
  dealer_payment_instructions?: string | null;
  buyer_id: string;
  status: OrderStatus;
  payment_status?: PaymentStatus;
  subtotal: number;
  currency: string;
  buyer_name: string;
  buyer_phone: string;
  delivery_note: string | null;
  created_at: string;
  items?: OrderItemRow[];
}
