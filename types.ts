
export enum UserRole {
  ADMIN = 'ADMIN',
  ASSOCIATION = 'ASSOCIATION',
  MEMBER = 'MEMBER'
}

export enum ProductType {
  REGULAR = 'REGULAR',
  STAGE = 'STAGE'
}

export interface AssociationMember {
  id: string;
  name: string;
  email: string;
  joinDate: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  tags: string[];
  isCustom?: boolean;
  isHidden?: boolean;
  type: ProductType;
  stock?: number;
  description?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  address: string;
  city: string;
  zipCode: string;
  phone: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  channels: ('APP' | 'EMAIL' | 'WHATSAPP')[];
}

export interface Association {
  id: string;
  name: string;
  logo: string;
  category: string;
  totalDonations: number;
  pendingCerfas: number;
  brandingColor: string;
  siret?: string;
  rib?: string;
  affiliationNumber?: string;
  membersList?: AssociationMember[];
  matchSchedule?: Match[];
  customProducts?: Product[];
  hiddenAdminProductIds?: string[];
  announcements?: Announcement[];
  consentRequired?: boolean;
}

export interface Match {
  id: string;
  opponent: string;
  date: string;
  location: string;
  score?: string;
}

export interface Shop {
  id: string;
  name: string;
  cashbackRate: number;
  logo: string;
  category: string;
  marginRate?: number;
  status?: 'Active' | 'Paused' | 'Maintenance';
}
