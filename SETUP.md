# Supabase setup

The public site works without a successful Supabase response. The project URL and anon key are already in `js/supabase-config.js`. If that request fails, the site keeps using `js/contact.js`, `js/projects.js`, and `js/site-data.js`.

Use the anon key only. Do not put a service role key in the repository.

## 1. Create the project

1. Create a project at [supabase.com](https://supabase.com).
2. In Project Settings, then API, copy the project URL and the `anon` `public` key.

## 2. Run the SQL

1. Open the SQL editor.
2. Paste and run `supabase/schema.sql`.
3. Paste and run `supabase/seed.sql`.

`schema.sql` creates the tables, turns on row level security, and creates the public `portfolio` storage bucket. Visitors can read published rows and files. Insert, update, and delete are allowed only when `public.admins` contains that signed-in user. Signing in with GitHub is not enough on its own.

## 3. GitHub sign-in

1. In Supabase, open Authentication, then Providers, then GitHub, and turn it on.
2. Create a GitHub OAuth app at [github.com/settings/developers](https://github.com/settings/developers).
3. Set the GitHub OAuth app authorization callback URL to `https://guvthasbpooysrjkzigw.supabase.co/auth/v1/callback`.
4. Paste the GitHub client id and client secret into the Supabase GitHub provider.
5. In Authentication, then URL configuration, set the site URL to `https://kathleah17.github.io/Kathleah_portfolio-2026`.
6. Add these redirect URLs:
   - `https://kathleah17.github.io/Kathleah_portfolio-2026/admin.html`
   - `http://127.0.0.1:8765/admin.html` if you want to sign in from a local preview

## 4. Add yourself as the only editor

1. Open `admin.html` and sign in with GitHub.
2. The page shows your user id because you are not on the allowlist yet.
3. In the Supabase SQL editor, run this with that id and your GitHub login:

```sql
insert into public.admins (user_id, github_login)
values ('PASTE-USER-ID', 'Kathleah17');
```

4. Sign out and sign in again. The editor opens only for that user.

Anyone else who signs in with GitHub sees the allowlist message and cannot write rows or upload files.

## 5. Public key

`js/supabase-config.js` already has the project URL `https://guvthasbpooysrjkzigw.supabase.co` and the anon key. Do not replace that with a service role key.

After a refresh, the home page, projects page, and Power BI file list read published rows from Supabase. If the request fails, they fall back to the static files.

## 6. Apply the dashboard migration

The inquiries inbox and expertise essays need a second SQL file. In the SQL editor, run `supabase/migrations/20261116023000_admin_dashboard.sql`. The site does not apply it for you. Until it is applied, the public contact form reports that the inbox is not ready, and the admin inquiries and expertise screens explain that.

## 7. Email and password sign-in

There is no public sign-up form.

1. In Supabase, open Authentication, then Users, then Add user. Create the email and password there.
2. Turn on the Email provider if it is off. For “Forgot password”, set the redirect URL to `https://kathleah17.github.io/Kathleah_portfolio-2026/admin.html`.
3. Sign in once on `admin.html` with that email. If it is a different user from GitHub, the page shows a second user id. Add it:

```sql
insert into public.admins (user_id, github_login)
values ('PASTE-EMAIL-USER-ID', null);
```

Linking the email identity to the existing GitHub user in the Supabase dashboard is an alternative. Then one `public.admins` row covers both sign-in methods. Writes still depend on that allowlist and row level security, not on which button was used.

## 8. Meeting booking and email notification

These are separate. The site still works if only one of them is filled in.

### Google Calendar appointment schedule

1. Sign in to Google Calendar as kathleaht17@gmail.com.
2. Open Create, then Appointment schedule.
3. Set the meeting length and the hours she is free. Turn on Google Meet so the booking page adds a Meet link.
4. Save the schedule. Open the booking page and copy its link. It looks like `https://calendar.google.com/calendar/appointments/schedules/...`.
5. Paste that link in `admin.html` under Contact & Socials, in Booking page URL, and save. Until the `booking_url` column exists, run the SQL in `supabase/migrations/20261217074200_contact_booking.sql` first.
6. For a static fallback before Supabase has the column, replace `TODO-BOOKING-URL` in `js/contact.js` (`bookingUrl`).

While the value is still `TODO-BOOKING-URL`, the Schedule a meeting card explains that scheduling opens soon and points visitors to email. It does not load an empty frame.

### Web3Forms

1. Open [web3forms.com](https://web3forms.com) and create an access key for kathleaht17@gmail.com.
2. Leave the autoresponder off. She confirms any reply herself.
3. Paste the access key over `TODO-WEB3FORMS-KEY` in `js/contact.js` (`web3formsKey`). The key is public by design. Do not put a service role key here.

Until that placeholder is replaced, the contact form still saves to `public.inquiries` and skips the email step. The Email me button uses the Gmail address from the contact row and does not need Web3Forms.

## 9. Keyboard shortcut

`js/admin-shortcut.js` holds `ADMIN_SHORTCUT`. The default is `TODO-SET-CODE`. Change that string to a private phrase. Typing it on a public page only redirects to `admin.html`. The code is visible in public JavaScript, so it is not a password and it does not grant access. Supabase sign-in and `public.is_admin()` remain the protection.

## What to edit later

- Contact links and the hiring email address: the Contact form in `admin.html`, or `js/contact.js` before Supabase is connected.
- The meeting link: Booking page URL in that same Contact form, or `bookingUrl` in `js/contact.js`.
- The email notification key: `web3formsKey` in `js/contact.js`.
- Projects, tech stack, and Power BI files: the Projects form. Uploads go to the `portfolio` bucket and the public URL is stored on the row.
- A chip is hidden when its URL is empty. A value that starts with `TODO:` stays visible as a placeholder.
