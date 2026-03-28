import { Timestamp } from 'firebase/firestore';

export interface Post {
  id: string;
  creator_id: string;
  title: string;
  quick_pitch: string;
  full_details: string;
  partnership_type: string;
  banner_image?: string;
  project_type_tags?: string[];
  blockchain_tags?: string[];
  status: 'active' | 'ended';
  created_at: string;
  updated_at: string;
  proposal_count: number;
}

export interface CreatePostData {
  creator_id: string;
  title: string;
  quick_pitch: string;
  full_details: string;
  partnership_type: string;
  banner_image?: string;
  project_type_tags?: string[];
  blockchain_tags?: string[];
}

export interface UpdatePostData {
  title?: string;
  quick_pitch?: string;
  full_details?: string;
  partnership_type?: string;
  banner_image?: string;
  project_type_tags?: string[];
  blockchain_tags?: string[];
}

export interface PartnershipType {
  value: string;
  label: string;
  color: string;
}

export const PARTNERSHIP_TYPES: PartnershipType[] = [
  { value: 'ecosystem-seeker', label: 'Ecosystem Seeker', color: '#4ADE80' },
  { value: 'ecosystem-provider', label: 'Ecosystem Provider', color: '#166534' },
  { value: 'infrastructure-seeker', label: 'Infrastructure Seeker', color: '#60A5FA' },
  { value: 'infrastructure-provider', label: 'Infrastructure Provider', color: '#1E3A8A' },
  { value: 'security-seeker', label: 'Security Seeker', color: '#FBBF24' },
  { value: 'security-provider', label: 'Security Provider', color: '#92400E' },
  { value: 'funding-seeker', label: 'Funding Seeker', color: '#2DD4BF' },
  { value: 'funding-provider', label: 'Funding Provider', color: '#0D9488' },
  { value: 'launchpad-seeker', label: 'Launchpad Seeker', color: '#C084FC' },
  { value: 'launchpad-provider', label: 'Launchpad Provider', color: '#7E22CE' },
  { value: 'ama-host', label: 'AMA - Host', color: '#3B82F6' },
  { value: 'ama-guest', label: 'AMA - Guest', color: '#93C5FD' },
  { value: 'game-night', label: 'Game Night', color: '#F97316' },
  { value: 'cross-promotion', label: 'Cross Promotion', color: '#EC4899' },
  { value: 'giveaway', label: 'Giveaway', color: '#EAB308' },
  { value: 'airdrop', label: 'Airdrop', color: '#EAB308' }
];