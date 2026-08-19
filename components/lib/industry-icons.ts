// Purely decorative icon-per-taxonomy mapping used to give cards a visual anchor
// in place of real photos (the backend intentionally has no image/document upload,
// see docs/architecture.md §"Что осознанно НЕ делаем"). Built from the existing
// Industry/BuyerType enums, so it never invents data — only how it's illustrated.
import {
  Bank,
  Bed,
  Cloud,
  Factory,
  GraduationCap,
  Heartbeat,
  House,
  Leaf,
  Lightning,
  Newspaper,
  ShoppingCart,
  SquaresFour,
  Truck,
  Buildings,
  Handshake,
  IdentificationCard,
  UserCircle,
  Users,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { BuyerType, Industry } from "@/components/lib/types";

export const INDUSTRY_ICONS: Record<Industry, Icon> = {
  SAAS: Cloud,
  ECOMMERCE: ShoppingCart,
  MANUFACTURING: Factory,
  HEALTHCARE: Heartbeat,
  REAL_ESTATE: House,
  FINTECH: Bank,
  LOGISTICS: Truck,
  EDUCATION: GraduationCap,
  ENERGY: Lightning,
  HOSPITALITY: Bed,
  MEDIA: Newspaper,
  AGRICULTURE: Leaf,
  OTHER: SquaresFour,
};

export const BUYER_TYPE_ICONS: Record<BuyerType, Icon> = {
  INDIVIDUAL: UserCircle,
  STRATEGIC: Handshake,
  PE_FUND: Buildings,
  VENTURE_FUND: Lightning,
  FAMILY_OFFICE: Users,
  SEARCH_FUND: IdentificationCard,
};
