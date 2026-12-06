export type AttendanceChoice =
  | "Yes, we'll be there!"
  | "Sorry, can't make it";

export interface RsvpPayload {
  guestName: string;
  attending: AttendanceChoice;
  adults: number;
  children: number;
  note: string;
}

export interface RsvpApiResponse {
  ok: boolean;
  message?: string;
  error?: string;
}
