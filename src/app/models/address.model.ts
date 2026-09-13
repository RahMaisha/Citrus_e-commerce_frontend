export interface Address {
  id?: number;
  label?: string;
  full_name: string;
  phone: string;
  address_line: string;
  apartment?: string;
  city: string;
  postal_code: string;
  is_default?: boolean;
}
