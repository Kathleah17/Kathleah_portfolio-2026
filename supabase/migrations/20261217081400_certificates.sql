-- Certificates Kathleah chooses to publish.
-- Apply this in the Supabase SQL editor. The site does not apply it.
-- Uses public.is_admin() from schema.sql.
-- The three inserted rows are SAMPLE placeholders and stay unpublished.

create table if not exists public.certificates (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    issuer text not null,
    category text not null,
    issued_on date,
    credential_id text,
    verify_url text,
    image_url text,
    summary text,
    sort_order integer not null default 0,
    published boolean not null default false,
    sample boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint certificates_category check (category in ('admin', 'it', 'ai', 'social', 'marketing')),
    constraint certificates_title_len check (char_length(title) between 1 and 160),
    constraint certificates_issuer_len check (char_length(issuer) between 1 and 160),
    constraint certificates_credential_len check (credential_id is null or char_length(credential_id) <= 80),
    constraint certificates_verify_len check (verify_url is null or char_length(verify_url) <= 500),
    constraint certificates_image_len check (image_url is null or char_length(image_url) <= 500),
    constraint certificates_summary_len check (summary is null or char_length(summary) <= 400)
);

alter table public.certificates enable row level security;

drop policy if exists "public read certificates" on public.certificates;
create policy "public read certificates"
    on public.certificates
    for select
    to anon, authenticated
    using (published = true or public.is_admin());

drop policy if exists "admin write certificates" on public.certificates;
create policy "admin write certificates"
    on public.certificates
    for all
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

grant select on public.certificates to anon, authenticated;
grant insert, update, delete on public.certificates to authenticated;

-- Private original files. The public table never stores this path.
create table if not exists public.certificate_files (
    certificate_id uuid primary key references public.certificates (id) on delete cascade,
    original_path text not null,
    updated_at timestamptz not null default now(),
    constraint certificate_files_path_len check (char_length(original_path) between 1 and 300)
);

alter table public.certificate_files enable row level security;

drop policy if exists "admin read certificate files" on public.certificate_files;
create policy "admin read certificate files"
    on public.certificate_files
    for select
    to authenticated
    using (public.is_admin());

drop policy if exists "admin write certificate files" on public.certificate_files;
create policy "admin write certificate files"
    on public.certificate_files
    for all
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

grant select, insert, update, delete on public.certificate_files to authenticated;

insert into storage.buckets (id, name, public)
values ('certificates-private', 'certificates-private', false)
on conflict (id) do update set public = false;

drop policy if exists "certificates private admin read" on storage.objects;
create policy "certificates private admin read"
    on storage.objects
    for select
    to authenticated
    using (bucket_id = 'certificates-private' and public.is_admin());

drop policy if exists "certificates private admin insert" on storage.objects;
create policy "certificates private admin insert"
    on storage.objects
    for insert
    to authenticated
    with check (bucket_id = 'certificates-private' and public.is_admin());

drop policy if exists "certificates private admin update" on storage.objects;
create policy "certificates private admin update"
    on storage.objects
    for update
    to authenticated
    using (bucket_id = 'certificates-private' and public.is_admin())
    with check (bucket_id = 'certificates-private' and public.is_admin());

drop policy if exists "certificates private admin delete" on storage.objects;
create policy "certificates private admin delete"
    on storage.objects
    for delete
    to authenticated
    using (bucket_id = 'certificates-private' and public.is_admin());

insert into public.certificates (
    id, title, issuer, category, issued_on, credential_id, verify_url, image_url, summary, sort_order, published, sample
)
values
    (
        '11111111-1111-4111-8111-111111111101',
        'SAMPLE: Admin certificate',
        'SAMPLE issuer',
        'admin',
        null,
        null,
        null,
        null,
        'SAMPLE placeholder. This is not a credential Kathleah has earned. Replace it with a real certificate before publishing.',
        10,
        false,
        true
    ),
    (
        '11111111-1111-4111-8111-111111111102',
        'SAMPLE: IT support certificate',
        'SAMPLE issuer',
        'it',
        null,
        null,
        null,
        null,
        'SAMPLE placeholder. This is not a credential Kathleah has earned. Replace it with a real certificate before publishing.',
        20,
        false,
        true
    ),
    (
        '11111111-1111-4111-8111-111111111103',
        'SAMPLE: Social media and digital marketing certificate',
        'SAMPLE issuer',
        'social',
        null,
        null,
        null,
        null,
        'SAMPLE placeholder. This is not a credential Kathleah has earned. Replace it with a real certificate before publishing.',
        30,
        false,
        true
    )
on conflict (id) do nothing;
