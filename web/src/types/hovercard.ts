export interface HovercardData {
  id: string;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  photoURL?: string;
  projectName?: string;
  projectDescription?: string;
  profile_details?: {
    banner_url?: string;
    website?: string;
  };
  social_links?: {
    discord?: string;
    x?: string;
    telegram?: string;
  };
  project_types?: string[];
  blockchain_support?: string[];
}

export interface HovercardPosition {
  x: number;
  y: number;
  placement: 'top' | 'bottom' | 'left' | 'right';
}

export interface HovercardState {
  isVisible: boolean;
  isLoading: boolean;
  data: HovercardData | null;
  error: string | null;
  position: HovercardPosition;
}

export interface HovercardTriggerProps {
  userId: string;
  children: React.ReactNode;
  disabled?: boolean;
}