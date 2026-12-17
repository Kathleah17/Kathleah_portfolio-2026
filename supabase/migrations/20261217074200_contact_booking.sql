-- Booking link for the contact section.
-- Apply this in the Supabase SQL editor. The site does not apply it.
-- Existing contact policies already cover the new column:
-- public read for anon and authenticated, writes only for public.is_admin().

alter table public.contact
    add column if not exists booking_url text;

alter table public.contact
    drop constraint if exists contact_booking_url_len;

alter table public.contact
    add constraint contact_booking_url_len
    check (booking_url is null or char_length(booking_url) <= 1000);
