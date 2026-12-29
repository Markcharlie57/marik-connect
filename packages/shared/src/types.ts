export type AccountType = 'creative' | 'client' | 'production_company' | 'equipment_provider';

export type Profile = {
  id: string;
  username: string | null;
  display_name: string;
  headline: string | null;
  bio: string | null;
  city: string | null;
  country: string;
  account_type: AccountType;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

export type PortfolioItem = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  media_url: string | null;
  thumbnail_url: string | null;
  item_type: 'image' | 'video' | 'link';
  status: 'draft' | 'published';
  created_at: string;
};
