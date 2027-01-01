export type Theme = "black-gold" | "white-gold" | "pastel" | "modern-blue" | "floral" | "classic";
export type Card = {
  id: string; owner_id: string; slug: string; graduate_name: string; university: string | null;
  faculty: string | null; ceremony_date: string | null; message: string | null;
  theme: Theme; photo_url: string | null; qr_url: string | null; is_published: boolean;
  created_at: string;
};
export type Wish = {
  id: string; card_id: string; sender_name: string; message: string;
  intended_amount: number | null; gift_type: string | null; created_at: string;
};
