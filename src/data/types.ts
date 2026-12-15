export type CategoryId = 'food' | 'farms' | 'experiences' | 'camp' | 'souvenirs';

/** local = independent Al Dhafra business. mainstream = chains, hotels and operators based elsewhere, shown as "also nearby". */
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
  /**
   * Opening hours the app can check against the clock: Monday to Sunday separated by "|",
   * each day comma-separated "start-end" minutes after midnight ("" = closed; an end past 1440 runs past midnight).
   */
  schedule?: string;
  delivers_to_camps: boolean;
  delivery_areas_en?: string;
  delivery_areas_ar?: string;
  /** WhatsApp number, digits only in international format (9715XXXXXXXX), or '' when there is none. */
  whatsapp: string;
  /** Phone number for calls, digits only in international format (97128XXXXXX). */
  phone?: string;
  instagram?: string;
  website?: string;
  /** The business's public Google Maps page, for reviews and photos. */
  maps_url?: string;
  /** A freely licensed photo (credited in photo_credit), or the business's own once it has given permission. */
  photo_url?: string;
  /** e.g. "Jane Doe, CC BY-SA 4.0, via Wikimedia Commons" */
  photo_credit?: string;
  /** Where the photo_url photo comes from, for the credit link. */
  photo_page?: string;
  /**
   * The business's own photo from its Google Maps page. Shown to the public only once photo_permission is true;
   * until then only in development builds, so the team can see the app as it will look.
   */
  owner_photo_url?: string;
  photo_permission?: boolean;
  tags: string[];
  lat?: number;
  lng?: number;
  active: boolean;
  /**
   * true once the business has confirmed its listing with the team.
   * false for businesses compiled from public sources, which the app labels as such.
   */
  verified?: boolean;
  /** When the public details were last checked (YYYY-MM-DD). */
  checked_at?: string;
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

export type EventType = 'whatsapp_tap' | 'call_tap' | 'listing_view' | 'search' | 'update_request_tap' | 'visit';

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
  /** WhatsApp chats and calls started from the app. */
  whatsapp_taps: number;
};

export type StatsResponse = {
  visitors: number;
  searches: number;
  /** WhatsApp chats and calls started from the app. */
  whatsapp_taps: number;
  local_taps: number;
  perListing: ListingStats[];
};
