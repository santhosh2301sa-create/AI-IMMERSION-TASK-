export type ItemType = 'lost' | 'found';

export type ItemCategory =
  | 'Electronics'
  | 'Wallets & IDs'
  | 'Keys & Access'
  | 'Bags & Luggage'
  | 'Wearables'
  | 'Documents'
  | 'Optical & Audio'
  | 'Accessories';

export type ItemStatus = 'open' | 'matched' | 'verifying' | 'recovered' | 'archived';

export type MatchStatus = 'suggested' | 'verifying' | 'approved' | 'dismissed' | 'recovered';

export type ClaimStatus = 'pending' | 'approved' | 'rejected' | 'recovered';

export type AppLanguage = 'en' | 'ta';

export interface ItemReport {
  id: string;
  type: ItemType;
  title: string;
  category: ItemCategory;
  brand: string;
  color: string;
  material: string;
  description: string;
  locationName: string;
  latitude: number;
  longitude: number;
  dateOccurred: string; // YYYY-MM-DD
  status: ItemStatus;
  imageUrl: string;
  attributes: string[];
  verificationQuestion: string;
  reporterUid: string;
  reporterAlias: string;
  visibility: 'public';
  isDemo: boolean;
  duplicateWarningId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ItemPrivateDetails {
  itemId: string;
  reporterUid: string;
  contactEmail: string;
  contactPhone: string;
  secretAnswer: string;
}

export interface MatchRecord {
  id: string;
  lostItemId: string;
  foundItemId: string;
  lostOwnerUid: string;
  foundOwnerUid: string;
  overallScore: number;
  imageScore: number;
  textScore: number;
  locationScore: number;
  dateScore: number;
  attributeScore: number;
  distanceKm: number;
  explanationEn: string;
  explanationTa: string;
  engineUsed: string;
  status: MatchStatus;
  visibility: 'public' | 'private';
  isDemo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OwnershipClaim {
  id: string;
  matchId: string;
  lostItemId: string;
  foundItemId: string;
  claimantUid: string;
  responderUid: string;
  claimantAlias: string;
  verificationAnswer: string;
  proofDescription: string;
  status: ClaimStatus;
  reviewerNotes: string;
  recoveryPin: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  title: string;
  message: string;
  type: 'match' | 'verification' | 'recovery' | 'duplicate' | 'system';
  relatedItemId: string;
  relatedMatchId: string;
  isRead: boolean;
  createdAt: string;
}

export interface SearchResultItem {
  item: ItemReport;
  similarityScore: number;
  matchedDimensions: string[];
}
