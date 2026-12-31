// Every table lives in the "react_concepts" schema because the database is shared with other apps.
export const SCHEMA_VERSION = 3;
export const SCHEMA_NAME = "react_concepts";

export const SCHEMA = [
  `create table if not exists meta (id int primary key, version int not null)`,
  `create table if not exists users (
     id serial primary key, email text not null unique, name text not null,
     password_hash text not null, created_at timestamptz not null default now())`,
  `create table if not exists sessions (
     token_hash text primary key, user_id int not null references users(id) on delete cascade,
     expires_at timestamptz not null)`,
  `create table if not exists rate_limits (key text primary key, count int not null, reset_at timestamptz not null)`,
  `create table if not exists marks (
     user_id int not null references users(id) on delete cascade,
     kind text not null check (kind in ('learned','bookmark','solved')), item_id text not null,
     created_at timestamptz not null default now(), primary key (user_id, kind, item_id))`,
  `create table if not exists notes (
     user_id int not null references users(id) on delete cascade, id text not null, topic_id text not null,
     body text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
     primary key (user_id, id))`,
  `create table if not exists attempts (
     user_id int not null references users(id) on delete cascade, id text not null, mode text not null,
     score int not null, total int not null, created_at timestamptz not null default now(),
     primary key (user_id, id))`,
  `create table if not exists snippets (
     user_id int not null references users(id) on delete cascade, exercise_id text not null, code text not null,
     updated_at timestamptz not null default now(), primary key (user_id, exercise_id))`,
  // Review cards, the study plan and saved playgrounds: one small JSON document each.
  `create table if not exists states (
     user_id int not null references users(id) on delete cascade, kind text not null check (kind in ('review','plan','playground')),
     id text not null, value text not null, updated_at timestamptz not null default now(), primary key (user_id, kind, id))`,
  // Version 3: a one-time code that sets a new password, kept only as a hash. Empty for older accounts.
  `alter table users add column if not exists recovery_hash text`,
];
