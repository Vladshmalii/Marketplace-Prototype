// Taxonomy values + human labels (docs/architecture.md §2.3). Values are the
// contract; any change must come from the architect (see risk #10 in the doc).
import type {
  AccountStatus,
  AssetStatus,
  AssetType,
  AuditAction,
  AuditTargetType,
  BuyerType,
  ConversationStatus,
  DealType,
  Industry,
  Region,
  Role,
} from "./types";

export const INDUSTRIES: Industry[] = [
  "SAAS",
  "ECOMMERCE",
  "MANUFACTURING",
  "HEALTHCARE",
  "REAL_ESTATE",
  "FINTECH",
  "LOGISTICS",
  "EDUCATION",
  "ENERGY",
  "HOSPITALITY",
  "MEDIA",
  "AGRICULTURE",
  "OTHER",
];

export const INDUSTRY_LABELS: Record<Industry, string> = {
  SAAS: "SaaS / ПО",
  ECOMMERCE: "E-commerce",
  MANUFACTURING: "Производство",
  HEALTHCARE: "Здравоохранение",
  REAL_ESTATE: "Недвижимость",
  FINTECH: "Финтех",
  LOGISTICS: "Логистика",
  EDUCATION: "Образование",
  ENERGY: "Энергетика",
  HOSPITALITY: "Гостеприимство / HoReCa",
  MEDIA: "Медиа",
  AGRICULTURE: "Агросектор",
  OTHER: "Другое",
};

export const REGIONS: Region[] = [
  "NORTH_AMERICA",
  "LATIN_AMERICA",
  "EUROPE",
  "MIDDLE_EAST",
  "AFRICA",
  "ASIA",
  "OCEANIA",
];

export const REGION_LABELS: Record<Region, string> = {
  NORTH_AMERICA: "Северная Америка",
  LATIN_AMERICA: "Латинская Америка",
  EUROPE: "Европа",
  MIDDLE_EAST: "Ближний Восток",
  AFRICA: "Африка",
  ASIA: "Азия",
  OCEANIA: "Океания",
};

export const ASSET_TYPES: AssetType[] = [
  "OPERATING_BUSINESS",
  "STARTUP",
  "EQUITY_STAKE",
  "REAL_ESTATE",
  "DEBT_PORTFOLIO",
  "IP_ASSET",
];

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  OPERATING_BUSINESS: "Действующий бизнес",
  STARTUP: "Стартап",
  EQUITY_STAKE: "Доля в капитале",
  REAL_ESTATE: "Объект недвижимости",
  DEBT_PORTFOLIO: "Долговой портфель",
  IP_ASSET: "Интеллектуальная собственность",
};

export const DEAL_TYPES: DealType[] = ["FULL_ACQUISITION", "MAJORITY_STAKE", "MINORITY_STAKE", "ASSET_SALE", "MERGER"];

export const DEAL_TYPE_LABELS: Record<DealType, string> = {
  FULL_ACQUISITION: "Полное приобретение",
  MAJORITY_STAKE: "Контрольный пакет",
  MINORITY_STAKE: "Миноритарная доля",
  ASSET_SALE: "Продажа активов",
  MERGER: "Слияние",
};

export const BUYER_TYPES: BuyerType[] = ["INDIVIDUAL", "STRATEGIC", "PE_FUND", "VENTURE_FUND", "FAMILY_OFFICE", "SEARCH_FUND"];

export const BUYER_TYPE_LABELS: Record<BuyerType, string> = {
  INDIVIDUAL: "Частный инвестор",
  STRATEGIC: "Стратегический инвестор",
  PE_FUND: "Фонд прямых инвестиций",
  VENTURE_FUND: "Венчурный фонд",
  FAMILY_OFFICE: "Family office",
  SEARCH_FUND: "Search fund",
};

export const ASSET_STATUSES: AssetStatus[] = ["DRAFT", "ACTIVE", "PENDING", "SOLD", "ARCHIVED"];

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  DRAFT: "Черновик",
  ACTIVE: "Активно",
  PENDING: "На сделке",
  SOLD: "Продано",
  ARCHIVED: "В архиве",
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  ACTIVE: "Активен",
  SUSPENDED: "Приостановлен",
  REMOVED: "Удалён",
};

export const ROLE_LABELS: Record<Role, string> = {
  SELLER: "Продавец",
  BUYER: "Покупатель",
  PLATFORM_MANAGER: "Менеджер платформы",
};

export const CONVERSATION_STATUS_LABELS: Record<ConversationStatus, string> = {
  OPEN: "Открыт",
  CLOSED: "Закрыт",
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  USER_SUSPENDED: "Пользователь приостановлен",
  USER_REINSTATED: "Пользователь восстановлен",
  USER_REMOVED: "Пользователь удалён",
  ASSET_STATUS_CHANGED: "Статус актива изменён",
  ASSET_ARCHIVED: "Актив архивирован",
};

export const AUDIT_TARGET_TYPE_LABELS: Record<AuditTargetType, string> = {
  USER: "Пользователь",
  ASSET: "Актив",
};

/** Valid next-status transitions a seller/PM can pick from a given asset status (§2.4). */
export function nextAssetStatuses(current: AssetStatus): AssetStatus[] {
  switch (current) {
    case "DRAFT":
      return ["ACTIVE", "ARCHIVED"];
    case "ACTIVE":
      return ["PENDING", "SOLD", "ARCHIVED"];
    case "PENDING":
      return ["ACTIVE", "SOLD", "ARCHIVED"];
    case "SOLD":
      return ["ARCHIVED"];
    case "ARCHIVED":
      return ["ACTIVE"];
    default:
      return [];
  }
}
