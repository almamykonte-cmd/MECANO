export type Role = "garage" | "seller" | "admin";

export type Profile = {
  id: string;
  role: Role;
  organization_id: string | null;
  display_name: string;
  phone: string | null;
};

export type RequestStatus =
  | "needs_info"
  | "needs_admin"
  | "routed"
  | "offers_received"
  | "selected"
  | "closed"
  | "cancelled";

export type PartRequest = {
  id: string;
  request_number: number;
  garage_org_id: string;
  vehicle_make: string;
  vehicle_origin: string | null;
  vehicle_model: string;
  vehicle_year: number | null;
  motorization: string | null;
  part_name: string;
  part_category: string;
  part_reference: string | null;
  condition_preference: string;
  urgency: string;
  district: string;
  contact_phone: string;
  notes: string | null;
  status: RequestStatus;
  outcome: string | null;
  created_at: string;
};

export type SellerProfile = {
  organization_id: string;
  display_name: string;
  makes: string[];
  origins: string[];
  categories: string[];
  zones: string[];
  active: boolean;
};

export type MatchCandidate = SellerProfile & {
  score: number;
  reason: string;
};

export type SellerOffer = {
  id: string;
  request_id: string;
  seller_org_id: string;
  seller_name: string;
  result: "in_stock" | "colleague" | "searching" | "unavailable";
  proposed_part: string | null;
  reference: string | null;
  origin: string | null;
  condition: string | null;
  price_amount: number | null;
  price_type: "fixed" | "negotiable" | null;
  availability: string | null;
  location: string | null;
  warranty: string | null;
  compatibility_check: "reference" | "visual" | "other" | "unconfirmed";
  created_at: string;
};
