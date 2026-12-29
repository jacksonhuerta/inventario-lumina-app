export type Id = string | number;

export type Product = {
  id: Id;
  name: string;
  image_url: string | null;
  cost: number;
  price: number;
  stock: number;
  created_at: string;
};

export type SaleItem = {
  id: Id;
  sale_id: Id;
  product_id: Id | null;
  product_name: string;
  quantity: number;
  unit_cost: number;
  unit_price: number;
  subtotal: number;
};

export type Sale = {
  id: Id;
  customer_name: string;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: "pagado" | "parcial" | "pendiente";
  notes: string | null;
  created_at: string;
  sale_items: SaleItem[];
};

export type CartLine = { productId: Id; quantity: number };
