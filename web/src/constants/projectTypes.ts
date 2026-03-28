export interface ProjectType {
  name: string;
  color: string;
}

export const PROJECT_TYPES: Record<string, ProjectType> = {
  DeFi: { name: 'DeFi', color: '#26A17B' },
  YieldFarming: { name: 'Yield Farming', color: '#33D69F' },
  NFT: { name: 'NFT', color: '#8338EC' },
  'NFT-Data': { name: 'NFT Data', color: '#FFBA08' },
  'Play-To-Earn': { name: 'Play-To-Earn', color: '#F72585' },
  Privacy: { name: 'Privacy', color: '#212529' },
  'Layer 2': { name: 'Layer 2', color: '#6C757D' },
  Staking: { name: 'Staking', color: '#2A9D8F' },
  GameFi: { name: 'GameFi', color: '#F72585' },
  Collectibles: { name: 'Collectibles', color: '#A855F7' },
  Web3: { name: 'Web3', color: '#0077B6' },
  Metaverse: { name: 'Metaverse', color: '#7209B7' },
  Storage: { name: 'Storage', color: '#5E60CE' },
  Depin: { name: 'DePIN', color: '#4EA8DE' },
  Bridge: { name: 'Bridge', color: '#00A896' },
  Launchpad: { name: 'Launchpad', color: '#48BFE3' },
  'NFT Marketplace': { name: 'NFT Marketplace', color: '#F48C06' },
  DID: { name: 'DID', color: '#FCA311' },
  Social: { name: 'Social', color: '#57A0D3' },
  Infrastructure: { name: 'Infrastructure', color: '#003049' },
  'API Provider': { name: 'API Provider', color: '#ADB5BD' },
  Cefi: { name: 'CeFi', color: '#4361EE' },
  'NFT-Fi': { name: 'NFT-Fi', color: '#FAA307' },
  DAO: { name: 'DAO', color: '#D95D39' },
  Wallet: { name: 'Wallet', color: '#03045E' },
  'Layer 1': { name: 'Layer 1', color: '#495057' },
} as const;

export const PROJECT_TYPE_OPTIONS = Object.keys(PROJECT_TYPES);

export const getProjectTypeColor = (projectType: string): string => {
  return PROJECT_TYPES[projectType]?.color || '#6B7280'; // Default gray color
};

export const getProjectTypeName = (projectType: string): string => {
  return PROJECT_TYPES[projectType]?.name || projectType;
};