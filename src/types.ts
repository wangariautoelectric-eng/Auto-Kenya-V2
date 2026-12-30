export type UserRole = 'buyer' | 'dealer' | 'operator';
export interface Profile { id:string; full_name:string|null; role:UserRole; }
export interface Product { id:string; name:string; part_number:string|null; condition:string; quality:string|null; price:number; fits:string|null; image_url:string|null; category_name?:string; dealer_name?:string; town?:string; dealer_id:string; }
export interface CartItem extends Product { quantity:number; }
