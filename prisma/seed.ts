/**
 * N5Deal — demo seed data (skill: demo-seed)
 * =============================================================================
 *
 * Password for EVERY demo account: password123
 *
 * Quick QA login list (one per role/status, see full tables below for the rest):
 *   Platform Manager (ACTIVE) . admin1@n5deal.dev   / password123
 *   Platform Manager (ACTIVE) . admin2@n5deal.dev   / password123
 *   Seller (ACTIVE, verified) . seller1@n5deal.dev  / password123  (Nimbus Cloud Works)
 *   Seller (SUSPENDED)........ seller9@n5deal.dev   / password123  (Solara Energy Ventures)
 *   Seller (REMOVED)........... seller10@n5deal.dev / password123  (Golden Coast Hospitality)
 *   Buyer (ACTIVE)............. buyer1@n5deal.dev   / password123  (Blue Harbor Capital)
 *   Buyer (SUSPENDED).......... buyer9@n5deal.dev   / password123  (Meadowlane Retirement Trust)
 *   Buyer (REMOVED)............ buyer10@n5deal.dev  / password123  (Ferris Capital Partners)
 *
 * All 22 accounts: admin1-2, seller1-10, buyer1-10 @n5deal.dev — see the SELLERS / BUYERS
 * arrays below for company names, industries, regions and account statuses.
 *
 * Edge cases covered on purpose (see architecture.md §2.4, §4.3, §8):
 *   - buyer8 (Okafor Growth Partners) is interested in AGRICULTURE/OTHER industries in
 *     AFRICA — no seeded asset matches, so filtering assets against this buyer's stated
 *     interests must return an EMPTY result (no AGRICULTURE asset exists at all).
 *   - seller9 (SUSPENDED) and seller10 (REMOVED) still own ACTIVE assets (A17-A20): the
 *     rows must remain visible to the owner/PM but disappear from the public listing.
 *   - buyer9 (SUSPENDED) and buyer10 (REMOVED) exist to exercise the admin user-status
 *     flow and the "suspended/removed account tries to act" guard checks.
 *   - Conversation `cv-7` has zero messages (empty thread) and `assetId = null`
 *     (seller reached out to a buyer from the directory before any asset was discussed).
 *   - Conversation `cv-4` is a long 12-message thread with several unread messages on
 *     both sides; `cv-2` is a single unread message; `cv-8` is fully read and CLOSED.
 *
 *
 * Idempotency: every record is written with an explicit, deterministic `id` (or, where the
 * schema already defines a natural unique key — User.email, the profile's userId, the
 * BuyerIndustryInterest/BuyerRegionInterest composite unique — that key is used instead) and
 * created via `upsert`. Re-running `npm run db:seed` never duplicates rows.
 * No `Math.random()` is used anywhere; all variation comes from fixed arrays/loops so the
 * seed produces the exact same dataset on every run.
 */

import {
  PrismaClient,
  Role,
  AccountStatus,
  AssetStatus,
  AssetType,
  DealType,
  Industry,
  Region,
  BuyerType,
  ConversationInitiator,
  ConversationStatus,
  AuditAction,
  AuditTargetType,
} from '@prisma/client';
import { hashPassword } from '../lib/auth/password';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'password123';

// ---------------------------------------------------------------------------
// Platform Managers
// ---------------------------------------------------------------------------

const PLATFORM_MANAGERS = [
  { id: 'su-admin-1', email: 'admin1@n5deal.dev', name: 'Alice Morgan' },
  { id: 'su-admin-2', email: 'admin2@n5deal.dev', name: 'Daniel Cho' },
] as const;

// ---------------------------------------------------------------------------
// Sellers (10): >=5 industries, >=3 regions, includes 1 SUSPENDED + 1 REMOVED
// ---------------------------------------------------------------------------

interface SeedSeller {
  id: string;
  email: string;
  name: string;
  companyName: string;
  headline: string;
  bio: string;
  website: string | null;
  phone: string;
  region: Region;
  primaryIndustry: Industry;
  isVerified: boolean;
  status: AccountStatus;
}

const SELLERS: SeedSeller[] = [
  {
    id: 'su-seller-1',
    email: 'seller1@n5deal.dev',
    name: 'Marcus Yeboah',
    companyName: 'Nimbus Cloud Works',
    headline: 'Enterprise SaaS platform serving mid-market logistics and retail',
    bio: 'Nimbus Cloud Works builds workflow automation software for distributed teams, with a decade of enterprise contracts.',
    website: 'https://nimbuscloudworks.com',
    phone: '+1-415-555-0142',
    region: Region.NORTH_AMERICA,
    primaryIndustry: Industry.SAAS,
    isVerified: true,
    status: AccountStatus.ACTIVE,
  },
  {
    id: 'su-seller-2',
    email: 'seller2@n5deal.dev',
    name: 'Elena Voss',
    companyName: 'Meridian Commerce Group',
    headline: 'Pan-European e-commerce marketplace and D2C brand portfolio',
    bio: 'Meridian operates a multi-category marketplace and several direct-to-consumer apparel brands across the EU.',
    website: 'https://meridiancommerce.eu',
    phone: '+49-30-555-0187',
    region: Region.EUROPE,
    primaryIndustry: Industry.ECOMMERCE,
    isVerified: true,
    status: AccountStatus.ACTIVE,
  },
  {
    id: 'su-seller-3',
    email: 'seller3@n5deal.dev',
    name: 'Wei Chen',
    companyName: 'Ironclad Manufacturing Co',
    headline: 'Precision metal components for industrial and automotive OEMs',
    bio: 'Ironclad has supplied precision-machined components to automotive and industrial clients since 2005.',
    website: 'https://ironcladmfg.com',
    phone: '+86-21-5555-0193',
    region: Region.ASIA,
    primaryIndustry: Industry.MANUFACTURING,
    isVerified: false,
    status: AccountStatus.ACTIVE,
  },
  {
    id: 'su-seller-4',
    email: 'seller4@n5deal.dev',
    name: 'Sofia Ramirez',
    companyName: 'Wellpoint Health Partners',
    headline: 'Telehealth and diagnostics network across three US states',
    bio: 'Wellpoint runs a network of diagnostic labs and a telehealth platform serving underserved regions.',
    website: 'https://wellpointhealth.com',
    phone: '+1-312-555-0176',
    region: Region.NORTH_AMERICA,
    primaryIndustry: Industry.HEALTHCARE,
    isVerified: true,
    status: AccountStatus.ACTIVE,
  },
  {
    id: 'su-seller-5',
    email: 'seller5@n5deal.dev',
    name: 'Diego Fonseca',
    companyName: 'Harborview Realty Holdings',
    headline: 'Coastal commercial real estate portfolio across Latin America',
    bio: 'Harborview owns and manages coastal retail and office properties across four countries.',
    website: 'https://harborviewrealty.com',
    phone: '+55-21-5555-0164',
    region: Region.LATIN_AMERICA,
    primaryIndustry: Industry.REAL_ESTATE,
    isVerified: false,
    status: AccountStatus.ACTIVE,
  },
  {
    id: 'su-seller-6',
    email: 'seller6@n5deal.dev',
    name: 'Anke Lindqvist',
    companyName: 'Vertex Fintech Solutions',
    headline: 'Payments infrastructure and lending platform for SMBs',
    bio: 'Vertex builds payment rails and short-term lending products for European small businesses.',
    website: 'https://vertexfintech.eu',
    phone: '+46-8-555-0129',
    region: Region.EUROPE,
    primaryIndustry: Industry.FINTECH,
    isVerified: true,
    status: AccountStatus.ACTIVE,
  },
  {
    id: 'su-seller-7',
    email: 'seller7@n5deal.dev',
    name: 'Faisal Al-Amin',
    companyName: 'Continental Logistics Network',
    headline: 'Freight and last-mile delivery network across the Gulf region',
    bio: 'Continental operates freight hubs and a last-mile delivery fleet connecting six Gulf markets.',
    website: 'https://continentallogistics.me',
    phone: '+971-4-555-0155',
    region: Region.MIDDLE_EAST,
    primaryIndustry: Industry.LOGISTICS,
    isVerified: false,
    status: AccountStatus.ACTIVE,
  },
  {
    id: 'su-seller-8',
    email: 'seller8@n5deal.dev',
    name: 'Ngozi Adeyemi',
    companyName: 'Brightpath Education Group',
    headline: 'Online academy and vocational campuses across West Africa',
    bio: 'Brightpath combines an online learning academy with vocational training campuses.',
    website: 'https://brightpathedu.africa',
    phone: '+234-1-555-0138',
    region: Region.AFRICA,
    primaryIndustry: Industry.EDUCATION,
    isVerified: true,
    status: AccountStatus.ACTIVE,
  },
  {
    id: 'su-seller-9',
    email: 'seller9@n5deal.dev',
    name: 'Grace Halloran',
    companyName: 'Solara Energy Ventures',
    headline: 'Solar and wind generation assets across Oceania and Asia',
    bio: 'Solara develops and holds utility-scale renewable generation assets.',
    website: 'https://solaraenergy.com.au',
    phone: '+61-2-5555-0121',
    region: Region.OCEANIA,
    primaryIndustry: Industry.ENERGY,
    isVerified: true,
    status: AccountStatus.SUSPENDED,
  },
  {
    id: 'su-seller-10',
    email: 'seller10@n5deal.dev',
    name: 'Kenji Watanabe',
    companyName: 'Golden Coast Hospitality',
    headline: 'Resort and boutique hotel collection across Asia-Pacific',
    bio: 'Golden Coast owns resort properties and a boutique hotel brand across the Asia-Pacific region.',
    website: 'https://goldencoasthospitality.com',
    phone: '+81-3-5555-0147',
    region: Region.ASIA,
    primaryIndustry: Industry.HOSPITALITY,
    isVerified: false,
    status: AccountStatus.REMOVED,
  },
];

// ---------------------------------------------------------------------------
// Buyers (10): checkSize ranges partly overlap seeded assets, partly don't
// (buyer8 is the deliberate "empty filter result" edge case).
// Includes 1 SUSPENDED + 1 REMOVED.
// ---------------------------------------------------------------------------

interface SeedBuyer {
  id: string;
  email: string;
  name: string;
  displayName: string;
  headline: string;
  bio: string;
  website: string | null;
  phone: string;
  buyerType: BuyerType;
  checkSizeMin: number;
  checkSizeMax: number;
  acquisitionTimeline: string | null;
  isPublic: boolean;
  status: AccountStatus;
  industries: Industry[];
  regions: Region[];
}

const BUYERS: SeedBuyer[] = [
  {
    id: 'su-buyer-1',
    email: 'buyer1@n5deal.dev',
    name: 'Jonathan Pierce',
    displayName: 'Blue Harbor Capital',
    headline: 'Growth-stage PE fund focused on SaaS and fintech buyouts',
    bio: "Blue Harbor Capital acquires majority stakes in profitable SaaS and fintech businesses in North America and Europe.",
    website: 'https://blueharborcapital.com',
    phone: '+1-212-555-0198',
    buyerType: BuyerType.PE_FUND,
    checkSizeMin: 2_000_000,
    checkSizeMax: 20_000_000,
    acquisitionTimeline: '6-12 months',
    isPublic: true,
    status: AccountStatus.ACTIVE,
    industries: [Industry.SAAS, Industry.FINTECH],
    regions: [Region.NORTH_AMERICA, Region.EUROPE],
  },
  {
    id: 'su-buyer-2',
    email: 'buyer2@n5deal.dev',
    name: 'Rachel Kim',
    displayName: 'Redstone Ventures',
    headline: 'Early-growth venture fund backing SaaS and e-commerce platforms',
    bio: 'Redstone Ventures invests in SaaS and e-commerce platforms with proven unit economics.',
    website: 'https://redstoneventures.com',
    phone: '+1-628-555-0163',
    buyerType: BuyerType.VENTURE_FUND,
    checkSizeMin: 500_000,
    checkSizeMax: 5_000_000,
    acquisitionTimeline: '3-6 months',
    isPublic: true,
    status: AccountStatus.ACTIVE,
    industries: [Industry.SAAS, Industry.ECOMMERCE],
    regions: [Region.NORTH_AMERICA],
  },
  {
    id: 'su-buyer-3',
    email: 'buyer3@n5deal.dev',
    name: 'Helena Kessler',
    displayName: 'Kessler Family Office',
    headline: 'Multi-generational family office seeking healthcare and real estate assets',
    bio: 'Kessler Family Office deploys patient capital into healthcare operators and income-producing real estate.',
    website: 'https://kesslerfo.com',
    phone: '+1-617-555-0112',
    buyerType: BuyerType.FAMILY_OFFICE,
    checkSizeMin: 5_000_000,
    checkSizeMax: 50_000_000,
    acquisitionTimeline: '12+ months',
    isPublic: true,
    status: AccountStatus.ACTIVE,
    industries: [Industry.HEALTHCARE, Industry.REAL_ESTATE],
    regions: [Region.NORTH_AMERICA, Region.EUROPE],
  },
  {
    id: 'su-buyer-4',
    email: 'buyer4@n5deal.dev',
    name: 'Arjun Malhotra',
    displayName: 'Atlas Strategic Holdings',
    headline: 'Strategic acquirer consolidating manufacturing and logistics operators in Asia',
    bio: 'Atlas Strategic Holdings is an industrial group acquiring manufacturing and logistics platforms across Asia and the Gulf.',
    website: 'https://atlasstrategic.asia',
    phone: '+65-6555-0175',
    buyerType: BuyerType.STRATEGIC,
    checkSizeMin: 10_000_000,
    checkSizeMax: 50_000_000,
    acquisitionTimeline: '6-12 months',
    isPublic: true,
    status: AccountStatus.ACTIVE,
    industries: [Industry.MANUFACTURING, Industry.LOGISTICS],
    regions: [Region.ASIA, Region.MIDDLE_EAST],
  },
  {
    id: 'su-buyer-5',
    email: 'buyer5@n5deal.dev',
    name: 'Thabo Nkosi',
    displayName: 'Northgate Search Partners',
    headline: 'Search fund pursuing a single acquisition in education or media',
    bio: 'Northgate Search Partners is a self-funded search vehicle looking to acquire and operate one education or media business.',
    website: 'https://northgatesearch.com',
    phone: '+27-11-555-0184',
    buyerType: BuyerType.SEARCH_FUND,
    checkSizeMin: 1_000_000,
    checkSizeMax: 8_000_000,
    acquisitionTimeline: '9-15 months',
    isPublic: true,
    status: AccountStatus.ACTIVE,
    industries: [Industry.EDUCATION, Industry.MEDIA],
    regions: [Region.AFRICA, Region.EUROPE],
  },
  {
    id: 'su-buyer-6',
    email: 'buyer6@n5deal.dev',
    name: 'Priya Nandan',
    displayName: 'Priya Nandan',
    headline: 'Independent operator looking for a first e-commerce acquisition',
    bio: 'Former e-commerce operations lead seeking to acquire and run a small direct-to-consumer brand.',
    website: null,
    phone: '+55-11-555-0129',
    buyerType: BuyerType.INDIVIDUAL,
    checkSizeMin: 100_000,
    checkSizeMax: 1_000_000,
    acquisitionTimeline: '1-3 months',
    isPublic: true,
    status: AccountStatus.ACTIVE,
    industries: [Industry.ECOMMERCE],
    regions: [Region.LATIN_AMERICA],
  },
  {
    id: 'su-buyer-7',
    email: 'buyer7@n5deal.dev',
    name: 'Oliver Bennett',
    displayName: 'Vantage Point Capital',
    headline: 'Infrastructure-focused PE fund targeting energy and fintech platforms',
    bio: 'Vantage Point Capital acquires energy generation assets and fintech infrastructure across Asia-Pacific.',
    website: 'https://vantagepointcapital.com',
    phone: '+61-3-555-0159',
    buyerType: BuyerType.PE_FUND,
    checkSizeMin: 20_000_000,
    checkSizeMax: 50_000_000,
    acquisitionTimeline: '12+ months',
    isPublic: true,
    status: AccountStatus.ACTIVE,
    industries: [Industry.ENERGY, Industry.FINTECH],
    regions: [Region.OCEANIA, Region.ASIA],
  },
  {
    // Deliberate edge case: no seeded asset is AGRICULTURE/OTHER, so filtering the
    // catalog against this buyer's stated interests must yield an EMPTY result.
    id: 'su-buyer-8',
    email: 'buyer8@n5deal.dev',
    name: 'Chidi Okafor',
    displayName: 'Okafor Growth Partners',
    headline: 'Strategic buyer seeking agriculture and diversified assets in Africa',
    bio: 'Okafor Growth Partners acquires agribusiness and diversified operating companies across sub-Saharan Africa.',
    website: 'https://okaforgrowth.africa',
    phone: '+234-1-555-0192',
    buyerType: BuyerType.STRATEGIC,
    checkSizeMin: 3_000_000,
    checkSizeMax: 15_000_000,
    acquisitionTimeline: '6-9 months',
    isPublic: true,
    status: AccountStatus.ACTIVE,
    industries: [Industry.AGRICULTURE, Industry.OTHER],
    regions: [Region.AFRICA],
  },
  {
    id: 'su-buyer-9',
    email: 'buyer9@n5deal.dev',
    name: 'Margaret Osei',
    displayName: 'Meadowlane Retirement Trust',
    headline: 'Retirement trust allocating to media assets in Oceania',
    bio: 'Meadowlane Retirement Trust makes small, income-focused allocations into regional media companies.',
    website: 'https://meadowlanetrust.com',
    phone: '+64-9-555-0146',
    buyerType: BuyerType.FAMILY_OFFICE,
    checkSizeMin: 500_000,
    checkSizeMax: 2_000_000,
    acquisitionTimeline: '3-6 months',
    isPublic: true,
    status: AccountStatus.SUSPENDED,
    industries: [Industry.MEDIA],
    regions: [Region.OCEANIA],
  },
  {
    id: 'su-buyer-10',
    email: 'buyer10@n5deal.dev',
    name: 'Ferris Doyle',
    displayName: 'Ferris Capital Partners',
    headline: 'Solo investor exploring small acquisitions in Africa',
    bio: 'Individual investor previously exploring small acquisition opportunities before account removal.',
    website: null,
    phone: '+27-21-555-0137',
    buyerType: BuyerType.INDIVIDUAL,
    checkSizeMin: 50_000,
    checkSizeMax: 300_000,
    acquisitionTimeline: null,
    isPublic: false,
    status: AccountStatus.REMOVED,
    industries: [Industry.OTHER],
    regions: [Region.AFRICA],
  },
];

// ---------------------------------------------------------------------------
// Assets (20): all 5 AssetStatus values, all 6 AssetType values, all 5
// DealType values, price spread ~$150K -> ~$49.5M.
// ---------------------------------------------------------------------------

interface SeedAsset {
  id: string;
  sellerId: string;
  title: string;
  summary: string;
  description: string;
  type: AssetType;
  dealType: DealType;
  industry: Industry;
  region: Region;
  location: string;
  askingPrice: number;
  revenue: number | null;
  ebitda: number | null;
  employeeCount: number | null;
  foundedYear: number | null;
  status: AssetStatus;
  createdAt: string;
  publishedAt: string | null;
}

const ASSETS: SeedAsset[] = [
  {
    id: 'as-1',
    sellerId: 'su-seller-1',
    title: 'Nimbus Cloud Works — Core Platform',
    summary: 'Enterprise workflow automation SaaS with sticky mid-market logistics customers.',
    description:
      'Core multi-tenant SaaS platform automating scheduling and dispatch workflows for logistics and retail operators. 60% of ARR from logistics customers, net revenue retention above 115%.',
    type: AssetType.STARTUP,
    dealType: DealType.FULL_ACQUISITION,
    industry: Industry.SAAS,
    region: Region.NORTH_AMERICA,
    location: 'Austin, USA',
    askingPrice: 4_200_000,
    revenue: 1_800_000,
    ebitda: 200_000,
    employeeCount: 32,
    foundedYear: 2019,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-05T09:00:00.000Z',
    publishedAt: '2026-06-06T09:00:00.000Z',
  },
  {
    id: 'as-2',
    sellerId: 'su-seller-1',
    title: 'Nimbus DataSync Suite',
    summary: 'Proprietary real-time data synchronization engine, patent pending.',
    description:
      'Standalone data-sync engine and its patent-pending conflict-resolution algorithm, currently licensed internally to the core platform and two external partners.',
    type: AssetType.IP_ASSET,
    dealType: DealType.MAJORITY_STAKE,
    industry: Industry.SAAS,
    region: Region.EUROPE,
    location: 'Dublin, Ireland',
    askingPrice: 12_500_000,
    revenue: 5_000_000,
    ebitda: 1_200_000,
    employeeCount: 58,
    foundedYear: 2016,
    status: AssetStatus.PENDING,
    createdAt: '2026-06-06T09:00:00.000Z',
    publishedAt: '2026-06-07T09:00:00.000Z',
  },
  {
    id: 'as-3',
    sellerId: 'su-seller-2',
    title: 'Meridian Marketplace Network',
    summary: 'Multi-category e-commerce marketplace with 120 employees across 3 EU hubs.',
    description:
      'Established marketplace connecting 4,000+ third-party sellers with EU consumers, including proprietary fulfillment and returns infrastructure.',
    type: AssetType.OPERATING_BUSINESS,
    dealType: DealType.FULL_ACQUISITION,
    industry: Industry.ECOMMERCE,
    region: Region.EUROPE,
    location: 'Amsterdam, Netherlands',
    askingPrice: 8_900_000,
    revenue: 15_000_000,
    ebitda: 900_000,
    employeeCount: 120,
    foundedYear: 2014,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-07T09:00:00.000Z',
    publishedAt: '2026-06-08T09:00:00.000Z',
  },
  {
    id: 'as-4',
    sellerId: 'su-seller-2',
    title: 'Meridian D2C Apparel Line',
    summary: 'Small direct-to-consumer apparel brand, just reached breakeven.',
    description:
      'Direct-to-consumer apparel label sold via the Meridian marketplace and its own storefront. Recently cut a slow-moving SKU line to reach breakeven.',
    type: AssetType.OPERATING_BUSINESS,
    dealType: DealType.ASSET_SALE,
    industry: Industry.ECOMMERCE,
    region: Region.LATIN_AMERICA,
    location: 'Bogota, Colombia',
    askingPrice: 480_000,
    revenue: 1_200_000,
    ebitda: -50_000,
    employeeCount: 14,
    foundedYear: 2021,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-08T09:00:00.000Z',
    publishedAt: '2026-06-09T09:00:00.000Z',
  },
  {
    id: 'as-5',
    sellerId: 'su-seller-3',
    title: 'Ironclad Precision Components',
    summary: 'Automotive and industrial precision-machining operation, two plants.',
    description:
      'Precision-machined component manufacturer serving automotive and industrial OEM clients since 2005, operating two plants with 340 employees.',
    type: AssetType.OPERATING_BUSINESS,
    dealType: DealType.FULL_ACQUISITION,
    industry: Industry.MANUFACTURING,
    region: Region.ASIA,
    location: 'Suzhou, China',
    askingPrice: 22_000_000,
    revenue: 40_000_000,
    ebitda: 5_500_000,
    employeeCount: 340,
    foundedYear: 2005,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-09T09:00:00.000Z',
    publishedAt: '2026-06-10T09:00:00.000Z',
  },
  {
    id: 'as-6',
    sellerId: 'su-seller-3',
    title: 'Ironclad Tooling Division',
    summary: 'Legacy tooling division, delisted after internal reorganization.',
    description:
      'Standalone tooling and die-casting division, previously listed for sale then archived after the seller decided to fold it back into core operations.',
    type: AssetType.EQUITY_STAKE,
    dealType: DealType.ASSET_SALE,
    industry: Industry.MANUFACTURING,
    region: Region.ASIA,
    location: 'Suzhou, China',
    askingPrice: 3_100_000,
    revenue: 6_000_000,
    ebitda: 400_000,
    employeeCount: 45,
    foundedYear: 2011,
    status: AssetStatus.ARCHIVED,
    createdAt: '2026-06-10T09:00:00.000Z',
    publishedAt: '2026-06-11T09:00:00.000Z',
  },
  {
    id: 'as-7',
    sellerId: 'su-seller-4',
    title: 'Wellpoint Telehealth Network',
    summary: 'Early-stage telehealth platform, EBITDA negative but growing fast.',
    description:
      'Telehealth platform connecting patients in underserved regions with specialists; still EBITDA-negative while scaling clinician supply.',
    type: AssetType.STARTUP,
    dealType: DealType.MINORITY_STAKE,
    industry: Industry.HEALTHCARE,
    region: Region.NORTH_AMERICA,
    location: 'Denver, USA',
    askingPrice: 6_400_000,
    revenue: 2_100_000,
    ebitda: -300_000,
    employeeCount: 27,
    foundedYear: 2020,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-11T09:00:00.000Z',
    publishedAt: '2026-06-12T09:00:00.000Z',
  },
  {
    id: 'as-8',
    sellerId: 'su-seller-4',
    title: 'Wellpoint Diagnostics Labs',
    summary: 'Diagnostics lab network with two new hospital contracts driving growth.',
    description:
      'Network of accredited diagnostic labs, currently in active buyer conversations, with recent EBITDA growth from two new hospital contracts and a pricing update.',
    type: AssetType.OPERATING_BUSINESS,
    dealType: DealType.FULL_ACQUISITION,
    industry: Industry.HEALTHCARE,
    region: Region.EUROPE,
    location: 'Lyon, France',
    askingPrice: 31_000_000,
    revenue: 28_000_000,
    ebitda: 6_200_000,
    employeeCount: 210,
    foundedYear: 2009,
    status: AssetStatus.PENDING,
    createdAt: '2026-06-12T09:00:00.000Z',
    publishedAt: '2026-06-13T09:00:00.000Z',
  },
  {
    id: 'as-9',
    sellerId: 'su-seller-5',
    title: 'Harborview Coastal Portfolio',
    summary: 'Coastal retail and office property portfolio across four countries.',
    description:
      'Income-producing coastal retail and office real estate portfolio spanning four Latin American countries, fully leased.',
    type: AssetType.REAL_ESTATE,
    dealType: DealType.ASSET_SALE,
    industry: Industry.REAL_ESTATE,
    region: Region.LATIN_AMERICA,
    location: 'Punta del Este, Uruguay',
    askingPrice: 18_500_000,
    revenue: 3_200_000,
    ebitda: 2_000_000,
    employeeCount: null,
    foundedYear: null,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-13T09:00:00.000Z',
    publishedAt: '2026-06-14T09:00:00.000Z',
  },
  {
    id: 'as-10',
    sellerId: 'su-seller-5',
    title: 'Harborview Downtown Offices',
    summary: 'Class A downtown office towers, still in draft listing.',
    description:
      'Two Class A office towers in a North American downtown core; listing is still being prepared and not yet published.',
    type: AssetType.REAL_ESTATE,
    dealType: DealType.ASSET_SALE,
    industry: Industry.REAL_ESTATE,
    region: Region.NORTH_AMERICA,
    location: 'Miami, USA',
    askingPrice: 49_500_000,
    revenue: 6_000_000,
    ebitda: 3_800_000,
    employeeCount: null,
    foundedYear: null,
    status: AssetStatus.DRAFT,
    createdAt: '2026-06-14T09:00:00.000Z',
    publishedAt: null,
  },
  {
    id: 'as-11',
    sellerId: 'su-seller-6',
    title: 'Vertex Payments Gateway',
    summary: 'PCI-DSS certified payments gateway for European SMBs.',
    description:
      'Payments gateway processing card and bank-transfer transactions for European small and mid-size merchants, fully PCI-DSS Level 1 certified.',
    type: AssetType.STARTUP,
    dealType: DealType.MAJORITY_STAKE,
    industry: Industry.FINTECH,
    region: Region.EUROPE,
    location: 'Stockholm, Sweden',
    askingPrice: 9_800_000,
    revenue: 3_400_000,
    ebitda: 150_000,
    employeeCount: 40,
    foundedYear: 2018,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-15T09:00:00.000Z',
    publishedAt: '2026-06-16T09:00:00.000Z',
  },
  {
    id: 'as-12',
    sellerId: 'su-seller-6',
    title: 'Vertex Lending Platform',
    summary: 'Closed deal: short-term SMB lending book, now sold.',
    description:
      'Short-term working-capital lending book for SMBs, originated and serviced in-house. Deal closed and confirmed sold by the seller.',
    type: AssetType.DEBT_PORTFOLIO,
    dealType: DealType.MINORITY_STAKE,
    industry: Industry.FINTECH,
    region: Region.MIDDLE_EAST,
    location: 'Dubai, UAE',
    askingPrice: 14_000_000,
    revenue: 4_700_000,
    ebitda: 900_000,
    employeeCount: 52,
    foundedYear: 2017,
    status: AssetStatus.SOLD,
    createdAt: '2026-06-16T09:00:00.000Z',
    publishedAt: '2026-06-17T09:00:00.000Z',
  },
  {
    id: 'as-13',
    sellerId: 'su-seller-7',
    title: 'Continental Freight Hub',
    summary: 'Regional freight hub network connecting six Gulf markets.',
    description:
      'Network of freight consolidation hubs connecting six Gulf markets, with long-term contracts with three regional retailers.',
    type: AssetType.OPERATING_BUSINESS,
    dealType: DealType.FULL_ACQUISITION,
    industry: Industry.LOGISTICS,
    region: Region.MIDDLE_EAST,
    location: 'Jeddah, Saudi Arabia',
    askingPrice: 16_200_000,
    revenue: 21_000_000,
    ebitda: 2_500_000,
    employeeCount: 180,
    foundedYear: 2008,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-17T09:00:00.000Z',
    publishedAt: '2026-06-18T09:00:00.000Z',
  },
  {
    id: 'as-14',
    sellerId: 'su-seller-7',
    title: 'Continental Last-Mile Fleet',
    summary: 'Last-mile delivery fleet, deal in progress (LOI signed).',
    description:
      'Owned last-mile delivery fleet of 140 vehicles serving e-commerce clients across the Gulf; currently under LOI with an undisclosed buyer.',
    type: AssetType.OPERATING_BUSINESS,
    dealType: DealType.ASSET_SALE,
    industry: Industry.LOGISTICS,
    region: Region.ASIA,
    location: 'Karachi, Pakistan',
    askingPrice: 5_500_000,
    revenue: 9_000_000,
    ebitda: 600_000,
    employeeCount: 90,
    foundedYear: 2015,
    status: AssetStatus.PENDING,
    createdAt: '2026-06-18T09:00:00.000Z',
    publishedAt: '2026-06-19T09:00:00.000Z',
  },
  {
    id: 'as-15',
    sellerId: 'su-seller-8',
    title: 'Brightpath Online Academy',
    summary: 'Small online learning academy, EBITDA negative, early stage.',
    description:
      'Subscription-based online academy offering vocational skills courses; still EBITDA-negative while acquiring its first cohorts.',
    type: AssetType.STARTUP,
    dealType: DealType.FULL_ACQUISITION,
    industry: Industry.EDUCATION,
    region: Region.AFRICA,
    location: 'Lagos, Nigeria',
    askingPrice: 150_000,
    revenue: 60_000,
    ebitda: -40_000,
    employeeCount: 6,
    foundedYear: 2022,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-19T09:00:00.000Z',
    publishedAt: '2026-06-20T09:00:00.000Z',
  },
  {
    id: 'as-16',
    sellerId: 'su-seller-8',
    title: 'Brightpath Vocational Campuses',
    summary: 'Vocational training campuses, still in draft listing.',
    description:
      'Two vocational training campuses with growing trades program enrollment; listing drafted but not yet published.',
    type: AssetType.OPERATING_BUSINESS,
    dealType: DealType.FULL_ACQUISITION,
    industry: Industry.EDUCATION,
    region: Region.EUROPE,
    location: 'Lisbon, Portugal',
    askingPrice: 6_500_000,
    revenue: 3_000_000,
    ebitda: 500_000,
    employeeCount: 95,
    foundedYear: 2010,
    status: AssetStatus.DRAFT,
    createdAt: '2026-06-20T09:00:00.000Z',
    publishedAt: null,
  },
  {
    id: 'as-17',
    sellerId: 'su-seller-9',
    title: 'Solara Solar Farms Portfolio',
    summary: 'Utility-scale solar farms with long-term PPAs, owner account suspended.',
    description:
      'Four utility-scale solar generation sites with an average remaining power purchase agreement term of 11 years.',
    type: AssetType.REAL_ESTATE,
    dealType: DealType.ASSET_SALE,
    industry: Industry.ENERGY,
    region: Region.OCEANIA,
    location: 'Adelaide, Australia',
    askingPrice: 38_000_000,
    revenue: 9_500_000,
    ebitda: 4_000_000,
    employeeCount: 60,
    foundedYear: 2013,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-21T09:00:00.000Z',
    publishedAt: '2026-06-22T09:00:00.000Z',
  },
  {
    id: 'as-18',
    sellerId: 'su-seller-9',
    title: 'Solara Wind Assets Bundle',
    summary: 'Onshore wind generation bundle, deal in progress, owner account suspended.',
    description:
      'Bundle of three onshore wind generation assets, currently in active negotiation with a strategic infrastructure buyer.',
    type: AssetType.REAL_ESTATE,
    dealType: DealType.ASSET_SALE,
    industry: Industry.ENERGY,
    region: Region.ASIA,
    location: 'Chennai, India',
    askingPrice: 27_500_000,
    revenue: 7_000_000,
    ebitda: 3_100_000,
    employeeCount: 38,
    foundedYear: 2012,
    status: AssetStatus.PENDING,
    createdAt: '2026-06-22T09:00:00.000Z',
    publishedAt: '2026-06-23T09:00:00.000Z',
  },
  {
    id: 'as-19',
    sellerId: 'su-seller-10',
    title: 'Golden Coast Resort Collection',
    summary: 'Resort property collection, owner account removed.',
    description:
      'Collection of four beachfront resort properties across the Asia-Pacific region; the seller account has since been removed by a Platform Manager.',
    type: AssetType.REAL_ESTATE,
    dealType: DealType.FULL_ACQUISITION,
    industry: Industry.HOSPITALITY,
    region: Region.ASIA,
    location: 'Phuket, Thailand',
    askingPrice: 44_000_000,
    revenue: 12_000_000,
    ebitda: 3_500_000,
    employeeCount: 400,
    foundedYear: 2007,
    status: AssetStatus.ACTIVE,
    createdAt: '2026-06-23T09:00:00.000Z',
    publishedAt: '2026-06-24T09:00:00.000Z',
  },
  {
    id: 'as-20',
    sellerId: 'su-seller-10',
    title: 'Golden Coast Boutique Hotels',
    summary: 'Boutique hotel brand, deal closed via merger, owner account removed.',
    description:
      'Boutique hotel brand with 6 properties, merged into a regional hospitality group; kept for history after the seller account was removed.',
    type: AssetType.OPERATING_BUSINESS,
    dealType: DealType.MERGER,
    industry: Industry.HOSPITALITY,
    region: Region.OCEANIA,
    location: 'Auckland, New Zealand',
    askingPrice: 9_200_000,
    revenue: 5_100_000,
    ebitda: 700_000,
    employeeCount: 85,
    foundedYear: 2016,
    status: AssetStatus.SOLD,
    createdAt: '2026-06-24T09:00:00.000Z',
    publishedAt: '2026-06-25T09:00:00.000Z',
  },
];

// ---------------------------------------------------------------------------
// Conversations + Messages (8 threads, varied length/status/read state)
// ---------------------------------------------------------------------------

interface SeedMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}

interface SeedConversation {
  id: string;
  buyerId: string;
  sellerId: string;
  assetId: string | null;
  initiatedBy: ConversationInitiator;
  status: ConversationStatus;
  messages: SeedMessage[];
}

const CONVERSATIONS: SeedConversation[] = [
  {
    id: 'cv-1',
    buyerId: 'su-buyer-1',
    sellerId: 'su-seller-1',
    assetId: 'as-1',
    initiatedBy: ConversationInitiator.BUYER,
    status: ConversationStatus.OPEN,
    messages: [
      {
        id: 'ms-1-1',
        senderId: 'su-buyer-1',
        body: "Hi Marcus, we've been tracking Nimbus Cloud Works for a few months — could you share the latest ARR breakdown by customer segment?",
        createdAt: '2026-07-20T10:00:00.000Z',
        readAt: '2026-07-20T10:20:00.000Z',
      },
      {
        id: 'ms-1-2',
        senderId: 'su-seller-1',
        body: 'Thanks for reaching out. About 60% of ARR comes from logistics customers, 25% retail, the rest is mixed. Happy to send a redacted cohort report.',
        createdAt: '2026-07-20T11:05:00.000Z',
        readAt: '2026-07-20T11:40:00.000Z',
      },
      {
        id: 'ms-1-3',
        senderId: 'su-buyer-1',
        body: "That would be great. Also, are you open to a majority-stake structure or only a full sale?",
        createdAt: '2026-07-20T14:12:00.000Z',
        readAt: '2026-07-21T08:00:00.000Z',
      },
      {
        id: 'ms-1-4',
        senderId: 'su-seller-1',
        body: "We'd consider a majority stake if the right partner brings distribution in the EU.",
        createdAt: '2026-07-21T09:30:00.000Z',
        readAt: null,
      },
    ],
  },
  {
    id: 'cv-2',
    buyerId: 'su-buyer-1',
    sellerId: 'su-seller-6',
    assetId: 'as-11',
    initiatedBy: ConversationInitiator.BUYER,
    status: ConversationStatus.OPEN,
    messages: [
      {
        id: 'ms-2-1',
        senderId: 'su-buyer-1',
        body: 'Anke, is the payments gateway PCI-DSS Level 1 certified end-to-end, including the merchant onboarding flow?',
        createdAt: '2026-07-23T09:00:00.000Z',
        readAt: null,
      },
    ],
  },
  {
    id: 'cv-3',
    buyerId: 'su-buyer-3',
    sellerId: 'su-seller-4',
    assetId: 'as-8',
    initiatedBy: ConversationInitiator.SELLER,
    status: ConversationStatus.OPEN,
    messages: [
      {
        id: 'ms-3-1',
        senderId: 'su-seller-4',
        body: "Hello Helena, given your fund's focus on healthcare I wanted to flag our diagnostics network — currently in advanced conversations but we'd welcome your interest.",
        createdAt: '2026-07-24T08:00:00.000Z',
        readAt: '2026-07-24T09:00:00.000Z',
      },
      {
        id: 'ms-3-2',
        senderId: 'su-buyer-3',
        body: "Thanks Sofia. What's driving the EBITDA growth over the last two years?",
        createdAt: '2026-07-24T09:30:00.000Z',
        readAt: '2026-07-24T10:00:00.000Z',
      },
      {
        id: 'ms-3-3',
        senderId: 'su-seller-4',
        body: 'Mainly volume from two new hospital contracts, plus a pricing update we rolled out in Q1.',
        createdAt: '2026-07-24T10:10:00.000Z',
        readAt: '2026-07-24T12:00:00.000Z',
      },
      {
        id: 'ms-3-4',
        senderId: 'su-buyer-3',
        body: 'Understood. Can we get access to the data room this week?',
        createdAt: '2026-07-24T12:30:00.000Z',
        readAt: '2026-07-25T09:00:00.000Z',
      },
      {
        id: 'ms-3-5',
        senderId: 'su-seller-4',
        body: "Yes, I'll have our advisor send credentials by Wednesday.",
        createdAt: '2026-07-25T09:15:00.000Z',
        readAt: '2026-07-25T09:45:00.000Z',
      },
      {
        id: 'ms-3-6',
        senderId: 'su-buyer-3',
        body: 'Perfect, looking forward to it.',
        createdAt: '2026-07-25T10:00:00.000Z',
        readAt: null,
      },
    ],
  },
  {
    id: 'cv-4',
    buyerId: 'su-buyer-4',
    sellerId: 'su-seller-3',
    assetId: 'as-5',
    initiatedBy: ConversationInitiator.BUYER,
    status: ConversationStatus.OPEN,
    messages: [
      {
        id: 'ms-4-1',
        senderId: 'su-buyer-4',
        body: "Wei, Atlas is interested in Ironclad's precision components business. Can we start with headline financials?",
        createdAt: '2026-07-27T08:00:00.000Z',
        readAt: '2026-07-27T08:30:00.000Z',
      },
      {
        id: 'ms-4-2',
        senderId: 'su-seller-3',
        body: 'Sure — FY revenue ~$40M, EBITDA ~$5.5M, 340 employees across two plants.',
        createdAt: '2026-07-27T09:00:00.000Z',
        readAt: '2026-07-27T09:15:00.000Z',
      },
      {
        id: 'ms-4-3',
        senderId: 'su-buyer-4',
        body: "What's the customer concentration like?",
        createdAt: '2026-07-27T09:30:00.000Z',
        readAt: '2026-07-27T10:00:00.000Z',
      },
      {
        id: 'ms-4-4',
        senderId: 'su-seller-3',
        body: 'Top 3 customers are ~35% of revenue combined; the largest single customer is ~15%.',
        createdAt: '2026-07-27T10:00:00.000Z',
        readAt: '2026-07-27T10:20:00.000Z',
      },
      {
        id: 'ms-4-5',
        senderId: 'su-buyer-4',
        body: 'Any pending litigation or environmental liabilities we should know about?',
        createdAt: '2026-07-27T10:45:00.000Z',
        readAt: '2026-07-27T11:00:00.000Z',
      },
      {
        id: 'ms-4-6',
        senderId: 'su-seller-3',
        body: 'Nothing material — one minor supplier dispute that was settled last year.',
        createdAt: '2026-07-27T11:15:00.000Z',
        readAt: '2026-07-27T11:45:00.000Z',
      },
      {
        id: 'ms-4-7',
        senderId: 'su-buyer-4',
        body: "Good. We'd want a management call next week if possible.",
        createdAt: '2026-07-28T08:30:00.000Z',
        readAt: '2026-07-28T09:00:00.000Z',
      },
      {
        id: 'ms-4-8',
        senderId: 'su-seller-3',
        body: 'Works for us — Tuesday or Wednesday afternoon?',
        createdAt: '2026-07-28T09:00:00.000Z',
        readAt: '2026-07-28T09:10:00.000Z',
      },
      {
        id: 'ms-4-9',
        senderId: 'su-buyer-4',
        body: 'Wednesday 3pm your time works.',
        createdAt: '2026-07-28T09:20:00.000Z',
        readAt: '2026-07-28T09:40:00.000Z',
      },
      {
        id: 'ms-4-10',
        senderId: 'su-seller-3',
        body: "Confirmed. I'll send a calendar invite and a teaser deck beforehand.",
        createdAt: '2026-07-28T09:40:00.000Z',
        readAt: null,
      },
      {
        id: 'ms-4-11',
        senderId: 'su-buyer-4',
        body: 'Sounds good, thank you.',
        createdAt: '2026-07-29T08:00:00.000Z',
        readAt: null,
      },
      {
        id: 'ms-4-12',
        senderId: 'su-seller-3',
        body: 'One more thing — are you open to an asset-only structure excluding the legacy tooling line?',
        createdAt: '2026-07-29T10:00:00.000Z',
        readAt: null,
      },
    ],
  },
  {
    id: 'cv-5',
    buyerId: 'su-buyer-6',
    sellerId: 'su-seller-2',
    assetId: 'as-4',
    initiatedBy: ConversationInitiator.BUYER,
    status: ConversationStatus.OPEN,
    messages: [
      {
        id: 'ms-5-1',
        senderId: 'su-buyer-6',
        body: 'Hi Elena, is the D2C apparel line profitable on a standalone basis excluding shared services?',
        createdAt: '2026-07-30T09:00:00.000Z',
        readAt: '2026-07-30T09:30:00.000Z',
      },
      {
        id: 'ms-5-2',
        senderId: 'su-seller-2',
        body: "Not yet — it just reached breakeven this quarter after we cut a slow-moving SKU line.",
        createdAt: '2026-07-30T13:00:00.000Z',
        readAt: null,
      },
    ],
  },
  {
    id: 'cv-6',
    buyerId: 'su-buyer-7',
    sellerId: 'su-seller-9',
    assetId: 'as-17',
    initiatedBy: ConversationInitiator.BUYER,
    status: ConversationStatus.OPEN,
    messages: [
      {
        id: 'ms-6-1',
        senderId: 'su-buyer-7',
        body: "Grace, we're evaluating the solar farms portfolio — what's the average remaining PPA term across the sites?",
        createdAt: '2026-07-31T08:00:00.000Z',
        readAt: '2026-07-31T10:00:00.000Z',
      },
      {
        id: 'ms-6-2',
        senderId: 'su-seller-9',
        body: 'About 11 years remaining on average across the four sites.',
        createdAt: '2026-07-31T10:30:00.000Z',
        readAt: '2026-07-31T14:00:00.000Z',
      },
      {
        id: 'ms-6-3',
        senderId: 'su-buyer-7',
        body: "Great, that fits our hold period. We'll follow up with a formal IOI next week.",
        createdAt: '2026-07-31T15:00:00.000Z',
        readAt: null,
      },
    ],
  },
  {
    // Empty thread on purpose: seller reached out from the buyer directory before any
    // specific asset was on the table, and no reply has been sent yet.
    id: 'cv-7',
    buyerId: 'su-buyer-2',
    sellerId: 'su-seller-1',
    assetId: null,
    initiatedBy: ConversationInitiator.SELLER,
    status: ConversationStatus.OPEN,
    messages: [],
  },
  {
    id: 'cv-8',
    buyerId: 'su-buyer-5',
    sellerId: 'su-seller-8',
    assetId: 'as-16',
    initiatedBy: ConversationInitiator.BUYER,
    status: ConversationStatus.CLOSED,
    messages: [
      {
        id: 'ms-8-1',
        senderId: 'su-buyer-5',
        body: 'Ngozi, could you share enrollment trends for the vocational campuses over the last 3 years?',
        createdAt: '2026-08-03T09:00:00.000Z',
        readAt: '2026-08-03T09:30:00.000Z',
      },
      {
        id: 'ms-8-2',
        senderId: 'su-seller-8',
        body: 'Enrollment grew about 18% year-over-year, driven mainly by the new trades program in year 2.',
        createdAt: '2026-08-03T12:00:00.000Z',
        readAt: '2026-08-03T12:30:00.000Z',
      },
      {
        id: 'ms-8-3',
        senderId: 'su-buyer-5',
        body: "That's encouraging. We'll pause here for now — thanks for the detail.",
        createdAt: '2026-08-03T13:30:00.000Z',
        readAt: '2026-08-03T14:00:00.000Z',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Audit log entries for the moderation actions behind the SUSPENDED/REMOVED
// accounts and one archived / one status-changed asset — covers every
// AuditAction and both AuditTargetType values.
// ---------------------------------------------------------------------------

interface SeedAuditLog {
  id: string;
  actorId: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  note: string;
  previousValue: string;
  newValue: string;
  createdAt: string;
}

const AUDIT_LOGS: SeedAuditLog[] = [
  {
    id: 'al-1',
    actorId: 'su-admin-1',
    action: AuditAction.USER_SUSPENDED,
    targetType: AuditTargetType.USER,
    targetId: 'su-seller-9',
    note: 'Multiple buyer complaints about slow response times; suspending pending review.',
    previousValue: 'ACTIVE',
    newValue: 'SUSPENDED',
    createdAt: '2026-08-05T10:00:00.000Z',
  },
  {
    id: 'al-2',
    actorId: 'su-admin-1',
    action: AuditAction.USER_REMOVED,
    targetType: AuditTargetType.USER,
    targetId: 'su-seller-10',
    note: 'Confirmed fraudulent asset listing during manual review; account removed.',
    previousValue: 'ACTIVE',
    newValue: 'REMOVED',
    createdAt: '2026-08-06T11:00:00.000Z',
  },
  {
    id: 'al-3',
    actorId: 'su-admin-2',
    action: AuditAction.USER_SUSPENDED,
    targetType: AuditTargetType.USER,
    targetId: 'su-buyer-9',
    note: 'Failed identity verification follow-up.',
    previousValue: 'ACTIVE',
    newValue: 'SUSPENDED',
    createdAt: '2026-08-07T09:00:00.000Z',
  },
  {
    id: 'al-4',
    actorId: 'su-admin-2',
    action: AuditAction.USER_REMOVED,
    targetType: AuditTargetType.USER,
    targetId: 'su-buyer-10',
    note: 'Requested account deletion; no active deals in progress.',
    previousValue: 'ACTIVE',
    newValue: 'REMOVED',
    createdAt: '2026-08-08T09:00:00.000Z',
  },
  {
    id: 'al-5',
    actorId: 'su-admin-1',
    action: AuditAction.ASSET_ARCHIVED,
    targetType: AuditTargetType.ASSET,
    targetId: 'as-6',
    note: 'Seller requested delisting after an internal reorganization.',
    previousValue: 'ACTIVE',
    newValue: 'ARCHIVED',
    createdAt: '2026-07-15T10:00:00.000Z',
  },
  {
    id: 'al-6',
    actorId: 'su-admin-2',
    action: AuditAction.ASSET_STATUS_CHANGED,
    targetType: AuditTargetType.ASSET,
    targetId: 'as-12',
    note: 'Deal closed; marking as sold per seller confirmation.',
    previousValue: 'PENDING',
    newValue: 'SOLD',
    createdAt: '2026-07-28T09:00:00.000Z',
  },
];

// ---------------------------------------------------------------------------
// Seed runner
// ---------------------------------------------------------------------------

async function main() {
  // Hashed once and reused for every demo account — deterministic content, faster seed run.
  const PASSWORD_HASH = await hashPassword(DEMO_PASSWORD);

  console.log('Seeding Platform Managers...');
  for (const pm of PLATFORM_MANAGERS) {
    await prisma.user.upsert({
      where: { email: pm.email },
      create: {
        id: pm.id,
        email: pm.email,
        passwordHash: PASSWORD_HASH,
        role: Role.PLATFORM_MANAGER,
        status: AccountStatus.ACTIVE,
        name: pm.name,
      },
      update: {
        passwordHash: PASSWORD_HASH,
        role: Role.PLATFORM_MANAGER,
        status: AccountStatus.ACTIVE,
        name: pm.name,
      },
    });
  }

  console.log('Seeding Sellers...');
  for (const seller of SELLERS) {
    const user = await prisma.user.upsert({
      where: { email: seller.email },
      create: {
        id: seller.id,
        email: seller.email,
        passwordHash: PASSWORD_HASH,
        role: Role.SELLER,
        status: seller.status,
        name: seller.name,
      },
      update: {
        passwordHash: PASSWORD_HASH,
        role: Role.SELLER,
        status: seller.status,
        name: seller.name,
      },
    });

    await prisma.sellerProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        companyName: seller.companyName,
        contactName: seller.name,
        headline: seller.headline,
        bio: seller.bio,
        website: seller.website,
        phone: seller.phone,
        region: seller.region,
        primaryIndustry: seller.primaryIndustry,
        isVerified: seller.isVerified,
      },
      update: {
        companyName: seller.companyName,
        contactName: seller.name,
        headline: seller.headline,
        bio: seller.bio,
        website: seller.website,
        phone: seller.phone,
        region: seller.region,
        primaryIndustry: seller.primaryIndustry,
        isVerified: seller.isVerified,
      },
    });
  }

  console.log('Seeding Buyers...');
  for (const buyer of BUYERS) {
    const user = await prisma.user.upsert({
      where: { email: buyer.email },
      create: {
        id: buyer.id,
        email: buyer.email,
        passwordHash: PASSWORD_HASH,
        role: Role.BUYER,
        status: buyer.status,
        name: buyer.name,
      },
      update: {
        passwordHash: PASSWORD_HASH,
        role: Role.BUYER,
        status: buyer.status,
        name: buyer.name,
      },
    });

    const profile = await prisma.buyerProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        displayName: buyer.displayName,
        contactName: buyer.name,
        headline: buyer.headline,
        bio: buyer.bio,
        website: buyer.website,
        phone: buyer.phone,
        buyerType: buyer.buyerType,
        checkSizeMin: buyer.checkSizeMin,
        checkSizeMax: buyer.checkSizeMax,
        currency: 'USD',
        acquisitionTimeline: buyer.acquisitionTimeline,
        isPublic: buyer.isPublic,
      },
      update: {
        displayName: buyer.displayName,
        contactName: buyer.name,
        headline: buyer.headline,
        bio: buyer.bio,
        website: buyer.website,
        phone: buyer.phone,
        buyerType: buyer.buyerType,
        checkSizeMin: buyer.checkSizeMin,
        checkSizeMax: buyer.checkSizeMax,
        currency: 'USD',
        acquisitionTimeline: buyer.acquisitionTimeline,
        isPublic: buyer.isPublic,
      },
    });

    for (const industry of buyer.industries) {
      await prisma.buyerIndustryInterest.upsert({
        where: { buyerProfileId_industry: { buyerProfileId: profile.id, industry } },
        create: { buyerProfileId: profile.id, industry },
        update: {},
      });
    }

    for (const region of buyer.regions) {
      await prisma.buyerRegionInterest.upsert({
        where: { buyerProfileId_region: { buyerProfileId: profile.id, region } },
        create: { buyerProfileId: profile.id, region },
        update: {},
      });
    }
  }

  console.log('Seeding Assets...');
  for (const asset of ASSETS) {
    await prisma.asset.upsert({
      where: { id: asset.id },
      create: {
        id: asset.id,
        sellerId: asset.sellerId,
        title: asset.title,
        summary: asset.summary,
        description: asset.description,
        type: asset.type,
        dealType: asset.dealType,
        industry: asset.industry,
        region: asset.region,
        location: asset.location,
        currency: 'USD',
        askingPrice: asset.askingPrice,
        revenue: asset.revenue,
        ebitda: asset.ebitda,
        employeeCount: asset.employeeCount,
        foundedYear: asset.foundedYear,
        status: asset.status,
        publishedAt: asset.publishedAt ? new Date(asset.publishedAt) : null,
        createdAt: new Date(asset.createdAt),
      },
      update: {
        sellerId: asset.sellerId,
        title: asset.title,
        summary: asset.summary,
        description: asset.description,
        type: asset.type,
        dealType: asset.dealType,
        industry: asset.industry,
        region: asset.region,
        location: asset.location,
        askingPrice: asset.askingPrice,
        revenue: asset.revenue,
        ebitda: asset.ebitda,
        employeeCount: asset.employeeCount,
        foundedYear: asset.foundedYear,
        status: asset.status,
        publishedAt: asset.publishedAt ? new Date(asset.publishedAt) : null,
      },
    });
  }

  console.log('Seeding Conversations and Messages...');
  for (const conv of CONVERSATIONS) {
    const lastMessage = conv.messages[conv.messages.length - 1];
    await prisma.conversation.upsert({
      where: { id: conv.id },
      create: {
        id: conv.id,
        assetId: conv.assetId,
        buyerId: conv.buyerId,
        sellerId: conv.sellerId,
        initiatedBy: conv.initiatedBy,
        status: conv.status,
        lastMessageAt: lastMessage ? new Date(lastMessage.createdAt) : null,
      },
      update: {
        assetId: conv.assetId,
        buyerId: conv.buyerId,
        sellerId: conv.sellerId,
        initiatedBy: conv.initiatedBy,
        status: conv.status,
        lastMessageAt: lastMessage ? new Date(lastMessage.createdAt) : null,
      },
    });

    for (const message of conv.messages) {
      await prisma.message.upsert({
        where: { id: message.id },
        create: {
          id: message.id,
          conversationId: conv.id,
          senderId: message.senderId,
          body: message.body,
          createdAt: new Date(message.createdAt),
          readAt: message.readAt ? new Date(message.readAt) : null,
        },
        update: {
          body: message.body,
          readAt: message.readAt ? new Date(message.readAt) : null,
        },
      });
    }
  }

  console.log('Seeding Audit Logs...');
  for (const log of AUDIT_LOGS) {
    await prisma.auditLog.upsert({
      where: { id: log.id },
      create: {
        id: log.id,
        actorId: log.actorId,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        note: log.note,
        previousValue: log.previousValue,
        newValue: log.newValue,
        createdAt: new Date(log.createdAt),
      },
      update: {
        note: log.note,
        previousValue: log.previousValue,
        newValue: log.newValue,
      },
    });
  }

  console.log('Seed complete.');
  console.log(
    `  Platform Managers: ${PLATFORM_MANAGERS.length}, Sellers: ${SELLERS.length}, Buyers: ${BUYERS.length}, Assets: ${ASSETS.length}, Conversations: ${CONVERSATIONS.length}, Audit logs: ${AUDIT_LOGS.length}`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
