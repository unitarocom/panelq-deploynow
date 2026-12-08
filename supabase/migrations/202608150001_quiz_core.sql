-- PANEL Q core schema.
-- Apply with `supabase db push` after linking a Supabase project.

create extension if not exists pgcrypto;

create type public.room_phase as enum (
  'lobby',
  'question',
  'answering',
  'closed',
  'reveal',
  'judged',
  'ranking'
);

create type public.reveal_mode as enum ('hidden', 'spotlight', 'all');
create type public.answer_mode as enum ('handwriting', 'text', 'pass');
create type public.answer_grade as enum ('pending', 'correct', 'incorrect');
create type public.participant_answer_status as enum (
  'waiting',
  'answering',
  'locked',
  'passed'
);

create table public.quiz_sets (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_set_id uuid not null references public.quiz_sets(id) on delete cascade,
  position integer not null check (position >= 0),
  prompt text not null check (char_length(prompt) between 1 and 500),
  image_path text,
  display_answer text not null check (char_length(display_answer) between 1 and 200),
  accepted_answers jsonb not null default '[]'::jsonb
    check (jsonb_typeof(accepted_answers) = 'array'),
  points integer not null default 10 check (points between 0 and 10000),
  timer_seconds integer check (timer_seconds is null or timer_seconds between 5 and 3600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (quiz_set_id, position)
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id) on delete cascade,
  quiz_set_id uuid not null references public.quiz_sets(id) on delete restrict,
  current_question_id uuid references public.quiz_questions(id) on delete set null,
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  title text not null check (char_length(title) between 1 and 120),
  phase public.room_phase not null default 'lobby',
  reveal_mode public.reveal_mode not null default 'hidden',
  spotlight_answer_id uuid,
  state_version bigint not null default 1 check (state_version > 0),
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 20),
  score integer not null default 0,
  answer_status public.participant_answer_status not null default 'waiting',
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (room_id, user_id)
);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  mode public.answer_mode not null,
  text_answer text check (text_answer is null or char_length(text_answer) <= 500),
  ink_strokes jsonb check (ink_strokes is null or jsonb_typeof(ink_strokes) = 'array'),
  image_path text,
  ocr_text text,
  ocr_candidates jsonb not null default '[]'::jsonb
    check (jsonb_typeof(ocr_candidates) = 'array'),
  grade public.answer_grade not null default 'pending',
  submitted_at timestamptz not null default now(),
  graded_at timestamptz,
  unique (room_id, question_id, participant_id),
  check (
    mode = 'pass'
    or (mode = 'text' and text_answer is not null)
    or (mode = 'handwriting' and ink_strokes is not null)
  )
);

create table public.room_question_results (
  room_id uuid not null references public.rooms(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  finalized_at timestamptz not null default now(),
  primary key (room_id, question_id)
);

create table public.room_events (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms(id) on delete cascade,
  version bigint not null,
  kind text not null check (char_length(kind) between 1 and 80),
  payload jsonb not null default '{}'::jsonb,
  idempotency_key uuid not null,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (room_id, version),
  unique (room_id, idempotency_key)
);

alter table public.rooms
  add constraint rooms_spotlight_answer_id_fkey
  foreign key (spotlight_answer_id) references public.answers(id) on delete set null;

create index quiz_questions_set_position_idx
  on public.quiz_questions (quiz_set_id, position);
create index rooms_organizer_idx on public.rooms (organizer_id);
create index participants_room_idx on public.participants (room_id);
create index answers_room_question_idx on public.answers (room_id, question_id);
create index room_events_room_version_idx on public.room_events (room_id, version desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger quiz_sets_set_updated_at
before update on public.quiz_sets
for each row execute function public.set_updated_at();

create trigger quiz_questions_set_updated_at
before update on public.quiz_questions
for each row execute function public.set_updated_at();

create trigger rooms_set_updated_at
before update on public.rooms
for each row execute function public.set_updated_at();

create or replace function public.is_room_host(target_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.rooms
    where id = target_room_id
      and organizer_id = (select auth.uid())
  );
$$;

create or replace function public.is_room_participant(target_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.participants
    where room_id = target_room_id
      and user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_room_host(uuid) from public;
revoke all on function public.is_room_participant(uuid) from public;
grant execute on function public.is_room_host(uuid) to authenticated;
grant execute on function public.is_room_participant(uuid) to authenticated;

alter table public.quiz_sets enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.rooms enable row level security;
alter table public.participants enable row level security;
alter table public.answers enable row level security;
alter table public.room_question_results enable row level security;
alter table public.room_events enable row level security;

create policy "organizers manage their quiz sets"
on public.quiz_sets for all to authenticated
using (organizer_id = (select auth.uid()))
with check (organizer_id = (select auth.uid()));

create policy "organizers manage their questions"
on public.quiz_questions for all to authenticated
using (
  exists (
    select 1 from public.quiz_sets
    where quiz_sets.id = quiz_questions.quiz_set_id
      and quiz_sets.organizer_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.quiz_sets
    where quiz_sets.id = quiz_questions.quiz_set_id
      and quiz_sets.organizer_id = (select auth.uid())
  )
);

create policy "room members read current quiz questions"
on public.quiz_questions for select to authenticated
using (
  exists (
    select 1 from public.rooms
    where rooms.quiz_set_id = quiz_questions.quiz_set_id
      and public.is_room_participant(rooms.id)
  )
);

create policy "room members can read rooms"
on public.rooms for select to authenticated
using (
  organizer_id = (select auth.uid())
  or public.is_room_participant(id)
);

create policy "organizers manage rooms"
on public.rooms for all to authenticated
using (organizer_id = (select auth.uid()))
with check (organizer_id = (select auth.uid()));

create policy "room members can read participants"
on public.participants for select to authenticated
using (public.is_room_host(room_id) or public.is_room_participant(room_id));

create policy "participants update their presence"
on public.participants for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "answers are visible only when allowed"
on public.answers for select to authenticated
using (
  public.is_room_host(room_id)
  or exists (
    select 1 from public.participants
    where participants.id = answers.participant_id
      and participants.user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.rooms
    where rooms.id = answers.room_id
      and public.is_room_participant(rooms.id)
      and rooms.phase in ('reveal', 'judged', 'ranking')
      and (
        rooms.reveal_mode = 'all'
        or rooms.spotlight_answer_id = answers.id
      )
  )
);

create policy "hosts read question results"
on public.room_question_results for select to authenticated
using (public.is_room_host(room_id));

create policy "room members read room events"
on public.room_events for select to authenticated
using (public.is_room_host(room_id) or public.is_room_participant(room_id));

create or replace function public.join_room(p_code text, p_display_name text)
returns public.participants
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_room public.rooms;
  joined_participant public.participants;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  if char_length(trim(p_display_name)) not between 1 and 20 then
    raise exception 'display name must be 1 to 20 characters';
  end if;

  select * into target_room
  from public.rooms
  where code = upper(trim(p_code))
    and phase in ('lobby', 'question')
  for update;

  if target_room.id is null then
    raise exception 'room not found or already started';
  end if;

  if not exists (
    select 1 from public.participants
    where room_id = target_room.id and user_id = auth.uid()
  ) and (
    select count(*) from public.participants where room_id = target_room.id
  ) >= 32 then
    raise exception 'room is full';
  end if;

  insert into public.participants (room_id, user_id, display_name)
  values (target_room.id, auth.uid(), trim(p_display_name))
  on conflict (room_id, user_id) do update
    set display_name = excluded.display_name,
        last_seen_at = now()
  returning * into joined_participant;

  return joined_participant;
end;
$$;

revoke all on function public.join_room(text, text) from public;
grant execute on function public.join_room(text, text) to authenticated;

create or replace function public.submit_answer(
  p_room_id uuid,
  p_question_id uuid,
  p_mode public.answer_mode,
  p_text_answer text default null,
  p_ink_strokes jsonb default null
)
returns public.answers
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_room public.rooms;
  actor public.participants;
  saved_answer public.answers;
begin
  select * into target_room from public.rooms where id = p_room_id for update;
  if target_room.phase <> 'answering' or target_room.current_question_id <> p_question_id then
    raise exception 'answering is not open for this question';
  end if;

  select * into actor
  from public.participants
  where room_id = p_room_id and user_id = auth.uid();
  if actor.id is null then raise exception 'not a room participant'; end if;

  if p_mode = 'text' and (p_text_answer is null or char_length(p_text_answer) > 500) then
    raise exception 'invalid text answer';
  end if;
  if p_mode = 'handwriting' and (
    p_ink_strokes is null
    or jsonb_typeof(p_ink_strokes) <> 'array'
    or octet_length(p_ink_strokes::text) > 250000
  ) then
    raise exception 'invalid handwriting answer';
  end if;

  insert into public.answers (
    room_id, question_id, participant_id, mode, text_answer, ink_strokes
  ) values (
    p_room_id, p_question_id, actor.id, p_mode, p_text_answer, p_ink_strokes
  )
  on conflict (room_id, question_id, participant_id) do nothing
  returning * into saved_answer;

  if saved_answer.id is null then
    raise exception 'answer is already locked';
  end if;

  update public.participants
  set answer_status = case when p_mode = 'pass' then 'passed' else 'locked' end,
      last_seen_at = now()
  where id = actor.id;

  return saved_answer;
end;
$$;

revoke all on function public.submit_answer(uuid, uuid, public.answer_mode, text, jsonb) from public;
grant execute on function public.submit_answer(uuid, uuid, public.answer_mode, text, jsonb) to authenticated;

create or replace function public.grade_answer(
  p_answer_id uuid,
  p_grade public.answer_grade,
  p_ocr_text text default null,
  p_ocr_candidates jsonb default '[]'::jsonb
)
returns public.answers
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_answer public.answers;
begin
  if p_grade = 'pending' then raise exception 'final grade required'; end if;

  update public.answers
  set grade = p_grade,
      ocr_text = p_ocr_text,
      ocr_candidates = coalesce(p_ocr_candidates, '[]'::jsonb),
      graded_at = now()
  where id = p_answer_id
    and public.is_room_host(room_id)
  returning * into saved_answer;

  if saved_answer.id is null then raise exception 'answer not found'; end if;
  return saved_answer;
end;
$$;

revoke all on function public.grade_answer(uuid, public.answer_grade, text, jsonb) from public;
grant execute on function public.grade_answer(uuid, public.answer_grade, text, jsonb) to authenticated;

create or replace function public.finalize_current_question(
  p_room_id uuid,
  p_expected_version bigint,
  p_idempotency_key uuid
)
returns public.rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_room public.rooms;
  target_points integer;
  did_finalize boolean;
begin
  select * into target_room from public.rooms where id = p_room_id for update;
  if target_room.organizer_id <> auth.uid() then raise exception 'host only'; end if;

  if exists (
    select 1 from public.room_events
    where room_id = p_room_id and idempotency_key = p_idempotency_key
  ) then
    return target_room;
  end if;
  if target_room.state_version <> p_expected_version then
    raise exception 'stale room state';
  end if;
  if target_room.current_question_id is null then raise exception 'no current question'; end if;

  update public.answers
  set grade = 'incorrect', graded_at = now()
  where room_id = p_room_id
    and question_id = target_room.current_question_id
    and grade = 'pending';

  insert into public.room_question_results (room_id, question_id)
  values (p_room_id, target_room.current_question_id)
  on conflict do nothing;
  did_finalize := found;

  if did_finalize then
    select points into target_points
    from public.quiz_questions where id = target_room.current_question_id;

    update public.participants
    set score = score + target_points
    where id in (
      select participant_id from public.answers
      where room_id = p_room_id
        and question_id = target_room.current_question_id
        and grade = 'correct'
    );
  end if;

  update public.rooms
  set phase = 'judged',
      reveal_mode = 'all',
      spotlight_answer_id = null,
      state_version = state_version + 1
  where id = p_room_id
  returning * into target_room;

  insert into public.room_events (
    room_id, version, kind, payload, idempotency_key, actor_id
  ) values (
    p_room_id,
    target_room.state_version,
    'question.finalized',
    jsonb_build_object('questionId', target_room.current_question_id),
    p_idempotency_key,
    auth.uid()
  );

  return target_room;
end;
$$;

revoke all on function public.finalize_current_question(uuid, bigint, uuid) from public;
grant execute on function public.finalize_current_question(uuid, bigint, uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'quiz-private',
  'quiz-private',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms'
  ) then alter publication supabase_realtime add table public.rooms; end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'participants'
  ) then alter publication supabase_realtime add table public.participants; end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'answers'
  ) then alter publication supabase_realtime add table public.answers; end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_events'
  ) then alter publication supabase_realtime add table public.room_events; end if;
end $$;
