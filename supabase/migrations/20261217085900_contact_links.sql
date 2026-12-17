-- Fill the public contact row with Kathleah's links.
-- Apply this in the Supabase SQL editor. The site does not apply it.
-- The columns already exist on public.contact. No new columns are required.
-- A value that still starts with TODO is left as-is by the site until this runs,
-- because the static file already has the same real links.

update public.contact
set
    email = 'kathleaht17@gmail.com',
    whatsapp = 'https://wa.me/639569739167?s=t',
    linkedin = 'https://www.linkedin.com/in/kathleah-tampus-458592288',
    instagram = 'https://www.instagram.com/kitkathkit_x_x',
    facebook = 'https://www.facebook.com/kat.catskid',
    x = 'https://x.com/KathMari1217',
    github = 'https://github.com/Kathleah17',
    updated_at = now()
where id = 1;
