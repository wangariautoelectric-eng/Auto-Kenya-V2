export type UserRole = 'buyer' | 'dealer' | 'operator';

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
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
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface OrderRow {
  id: string;
  order_number: string;
  dealer_id: string;
  buyer_id: string;
  status: 'pending' | 'accepted' | 'processing' | 'ready' | 'completed' | 'cancelled';
  subtotal: number;
  currency: string;
  buyer_name: string;
  buyer_phone: string;
  delivery_note: string | null;
  created_at: string;
}
