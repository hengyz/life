export interface PetProfile {
  id: number;
  name: string;
  avatar_url: string;
  birthday: string;
  home_date: string;
  breed: string;
  gender: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface TimelineMedia {
  id: number;
  node_id: number;
  type: 'image' | 'video';
  url: string;
  thumbnail_url: string;
  caption: string;
  sort_order: number;
  created_at: string;
}

export interface AnniversaryNode {
  id: number;
  title: string;
  event_date: string;
  thumb_url: string;
}

export interface TimelineNeighbor {
  id: number;
  title: string;
  event_date: string;
}

export interface TimelineNode {
  id: number;
  pet_id: number;
  title: string;
  content: string;
  event_date: string;
  location: string;
  tags: string[];
  cover_url: string;
  visibility: 'public' | 'private';
  sort_order: number;
  created_at: string;
  updated_at: string;
  media?: TimelineMedia[];
  prev?: TimelineNeighbor | null;
  next?: TimelineNeighbor | null;
}

export interface TimelineListResponse {
  nodes: TimelineNode[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface MediaInput {
  type: 'image' | 'video';
  url: string;
  thumbnail_url?: string;
  caption?: string;
  sort_order?: number;
}

export type TripStatus = 'planned' | 'ongoing' | 'completed';
export type TripVisibility = 'public' | 'private';

export interface Trip {
  id: number;
  title: string;
  description: string;
  cover_url: string;
  start_date: string;
  end_date: string;
  regions: string[];
  status: TripStatus;
  visibility: TripVisibility;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TripStop {
  id: number;
  trip_id: number;
  day_number: number;
  stop_date: string;
  location: string;
  lodging: string;
  mileage_note: string;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TripExpense {
  id: number;
  trip_id: number;
  category: string;
  name: string;
  amount: number;
  expense_date: string;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TripExpenseSummary {
  total: number;
  count: number;
  by_category: { category: string; total: number; count: number }[];
}

export interface TripListItem extends Trip {
  stop_count: number;
  expense_total: number;
}

export interface TripOverview {
  trip: Trip;
  stop_count: number;
  expense_summary: TripExpenseSummary;
}
