export type CategoryStatus = 'active' | 'coming_soon';

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  status: CategoryStatus;
  sort_order: number;
  image?: string;
  children?: Category[];
}
