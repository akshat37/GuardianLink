export interface User {
  id: string;
  phone: string;
  name: string | null;
  role: 'rider' | 'family';
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Contact {
  id: string;
  rider_id: string;
  name: string;
  phone: string;
  relationship: string | null;
  created_at: string;
}

export interface ContactCreate {
  name: string;
  phone: string;
  relationship: string | null;
}
