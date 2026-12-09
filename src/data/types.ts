export type CategoryId = 'food' | 'farms' | 'experiences' | 'camp' | 'souvenirs';

/** local = independent Al Dhafra seller (home kitchen, farm, maker). mainstream = "also nearby" layer. */
export type ListingKind = 'local' | 'mainstream';

export type Listing = {
  id: string;
  kind: ListingKind;
  category: CategoryId;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  area_en: string;
  area_ar: string;
  offers_en: string[];
  offers_ar: string[];
  price_note_en?: string;
  price_note_ar?: string;
  hours_en?: string;
  hours_ar?: string;
  delivers_to_camps: boolean;
  delivery_areas_en?: string;
  delivery_areas_ar?: string;
  /** Digits only, international format, e.g. 9715XXXXXXXX */
  whatsapp: string;
  instagram?: string;
  photo_url?: string;
  tags: string[];
  lat?: number;
  lng?: number;
  active: boolean;
  /** true for demo placeholders that are not real sellers */
  sample?: boolean;
  created_at?: string;
};

export type ListingDraft = Omit<Listing, 'id' | 'created_at'>;

export type SearchHit = {
  listing: Listing;
  reason_en?: string;
  reason_ar?: string;
};

export type SearchResponse = {
  mode: 'ai' | 'keyword';
  local: SearchHit[];
  alsoNearby: SearchHit[];
};

export type EventType = 'whatsapp_tap' | 'listing_view' | 'search' | 'update_request_tap' | 'visit';

export type TrackEvent = {
  type: EventType;
  listing_id?: string;
  query?: string;
  session_id: string;
  lang?: 'en' | 'ar';
};

export type ListingStats = {
  listing_id: string;
  name_en: string;
  kind: ListingKind;
  views: number;
  whatsapp_taps: number;
};

export type StatsResponse = {
  visitors: number;
  searches: number;
  whatsapp_taps: number;
  local_taps: number;
  perListing: ListingStats[];
};
