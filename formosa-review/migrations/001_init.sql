create table users (
  id uuid primary key,
  email text not null unique,
  password_hash text not null,
  name text not null,
  role text not null check (role in ('reviewer', 'owner', 'admin')),
  created_at timestamptz not null default now()
);

create table sessions (
  id uuid primary key,
  user_id uuid not null references users(id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table cities (
  slug text primary key,
  name_zh text not null,
  name_en text not null
);

create table categories (
  slug text primary key,
  kind text not null check (kind in ('business', 'service', 'product')),
  name_zh text not null,
  name_en text not null
);

create table listings (
  id uuid primary key,
  kind text not null check (kind in ('business', 'service', 'product')),
  slug text not null unique,
  name_zh text not null,
  name_en text not null,
  city_slug text not null references cities(slug),
  category_slug text not null references categories(slug),
  summary_zh text not null,
  summary_en text not null,
  address text not null default '',
  phone text not null default '',
  website text not null default '',
  status text not null check (status in ('pending', 'approved', 'rejected')),
  is_sample boolean not null default false,
  owner_user_id uuid references users(id),
  created_at timestamptz not null default now()
);

create table listing_photos (
  id uuid primary key,
  listing_id uuid not null references listings(id),
  mime text not null,
  bytes bytea not null,
  alt_text text not null default '',
  status text not null check (status in ('pending', 'approved', 'rejected')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table reviews (
  id uuid primary key,
  listing_id uuid not null references listings(id),
  user_id uuid not null references users(id),
  rating integer not null check (rating between 1 and 5),
  title text not null,
  body text not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table review_edits (
  id uuid primary key,
  review_id uuid not null references reviews(id),
  rating integer not null,
  title text not null,
  body text not null,
  edited_at timestamptz not null default now()
);

create table review_images (
  id uuid primary key,
  review_id uuid not null references reviews(id),
  mime text not null,
  bytes bytea not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table owner_claims (
  id uuid primary key,
  listing_id uuid not null references listings(id),
  user_id uuid not null references users(id),
  evidence text not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table business_responses (
  id uuid primary key,
  review_id uuid not null references reviews(id),
  user_id uuid not null references users(id),
  body text not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table reports (
  id uuid primary key,
  target_type text not null,
  target_id uuid not null,
  user_id uuid not null references users(id),
  reason text not null,
  status text not null check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create table disputes (
  id uuid primary key,
  review_id uuid not null references reviews(id),
  user_id uuid not null references users(id),
  statement text not null,
  status text not null check (status in ('open', 'upheld', 'denied')),
  created_at timestamptz not null default now()
);

create table moderation_log (
  id uuid primary key,
  actor_id uuid references users(id),
  action text not null,
  target_type text not null,
  target_id text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table contact_messages (
  id uuid primary key,
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table ai_tasks (
  id uuid primary key,
  role text not null,
  title text not null,
  detail text not null,
  status text not null check (status in ('queued', 'running', 'draft', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table ai_runs (
  id uuid primary key,
  role text not null,
  task_id uuid references ai_tasks(id),
  summary text not null,
  cost_units integer not null,
  created_at timestamptz not null default now()
);

create table ai_drafts (
  id uuid primary key,
  role text not null,
  task_id uuid references ai_tasks(id),
  title text not null,
  body text not null,
  status text not null check (status in ('draft', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table ai_schedules (
  role text primary key,
  interval_hours integer not null,
  enabled boolean not null default true,
  next_run_at timestamptz not null
);

create table page_views (
  id uuid primary key,
  path text not null,
  created_at timestamptz not null default now()
);

create index listings_kind_status on listings (kind, status);
create index reviews_listing on reviews (listing_id, status);
create index page_views_created on page_views (created_at);
