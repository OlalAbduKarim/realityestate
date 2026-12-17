import { Enquiry } from '../types/property';

export const BOOKING_SUBJECT_PREFIX = 'BOOKING REQUEST:';

export interface ParsedPropertyBooking {
  isBooking: boolean;
  bookingType: string;
  preferredDate: string;
  preferredNetwork: string;
  notes: string;
}

export function isBookingEnquiry(enquiry: Pick<Enquiry, 'subject'>): boolean {
  const subject = (enquiry.subject || '').trim();
  return subject.toUpperCase().startsWith(BOOKING_SUBJECT_PREFIX);
}

export function buildBookingSubject(
  propertyTitle: string,
  bookingType: string
): string {
  return `${BOOKING_SUBJECT_PREFIX} ${propertyTitle} — ${bookingType}`;
}

export function buildBookingMessage(params: {
  bookingType: string;
  preferredDate: string;
  preferredNetwork: string;
  contactNumber: string;
  notes?: string;
}): string {
  const trimmedNotes = params.notes?.trim();
  const lines = [
    `Booking Option: ${params.bookingType}`,
    `Preferred Timeline / Date: ${params.preferredDate}`,
    `Preferred Contact Line: ${params.preferredNetwork} (${params.contactNumber})`
  ];
  if (trimmedNotes) {
    lines.push(`Client Notes: ${trimmedNotes}`);
  }
  return lines.join('\n');
}

export function parseBookingEnquiry(enquiry: Enquiry): ParsedPropertyBooking {
  const isBooking = isBookingEnquiry(enquiry);
  let bookingType = 'Property Booking';
  if (isBooking && enquiry.subject) {
    const afterPrefix = enquiry.subject.slice(BOOKING_SUBJECT_PREFIX.length).trim();
    const parts = afterPrefix.split('—');
    if (parts.length > 1) {
      bookingType = parts.slice(1).join('—').trim() || bookingType;
    }
  }

  let preferredDate = '';
  let preferredNetwork = '';
  const extraLines: string[] = [];

  for (const rawLine of (enquiry.message || '').split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('Booking Option:')) {
      bookingType = line.replace('Booking Option:', '').trim() || bookingType;
    } else if (line.startsWith('Preferred Timeline / Date:')) {
      preferredDate = line.replace('Preferred Timeline / Date:', '').trim();
    } else if (line.startsWith('Preferred Contact Line:')) {
      preferredNetwork = line.replace('Preferred Contact Line:', '').trim();
    } else if (line.startsWith('Client Notes:')) {
      const note = line.replace('Client Notes:', '').trim();
      if (note) extraLines.push(note);
    } else {
      extraLines.push(line);
    }
  }

  return {
    isBooking,
    bookingType,
    preferredDate,
    preferredNetwork,
    notes: extraLines.join(' ')
  };
}

/**
 * Formats a client phone number into a clean WhatsApp URL for admin follow-up.
 * Handles Ugandan local numbers (07xxxxxxxx -> 2567xxxxxxxx) as well as international numbers.
 */
export function buildClientWhatsAppUrl(
  rawPhone: string,
  prefillMessage: string
): string | null {
  let digits = (rawPhone || '').replace(/[^0-9]/g, '');
  if (!digits) return null;

  if (digits.startsWith('0') && digits.length === 10) {
    digits = `256${digits.slice(1)}`;
  } else if (digits.length === 9 && digits.startsWith('7')) {
    digits = `256${digits}`;
  }

  if (digits.length < 9) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(prefillMessage)}`;
}
