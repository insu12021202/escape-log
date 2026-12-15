-- =====================================================================
-- BASELINE — 운영 DB에 이미 있는 상태. 운영에는 적용하지 않는다.
--
-- 2026-12-15 운영 스키마 스냅샷을 그대로 옮긴 기준선이다.
-- 운영에 이 파일을 실행하면 "already exists" 오류로 실패한다.
-- supabase CLI로 운영에 push하기 전에 먼저 적용됨으로 표시할 것:
--   supabase migration repair --status applied 20261215000000
-- 이후 변경은 이 파일을 고치지 말고 새 마이그레이션 파일로 추가한다.
-- =====================================================================

-- escape-log 운영 스키마 스냅샷 (2026-12-15, project fwotdumspofstxxanyfp)
-- 쑤가 읽기 전용 연결로 pg_catalog에서 뽑았어요. pg_dump 결과가 아니라서 GRANT, 시퀀스, auth/storage 내부는 빠져 있어요.
-- extensions: plpgsql, pg_stat_statements, uuid-ossp, pgcrypto, supabase_vault

-- ===== tables =====
create table public.groups (
  id uuid not null default gen_random_uuid(),
  name text not null,
  created_by uuid not null,
  created_at timestamp with time zone not null default now()
);
create table public.group_members (
  group_id uuid not null,
  user_id uuid not null,
  role text not null default 'member'::text,
  created_at timestamp with time zone not null default now()
);
create table public.profiles (
  id uuid not null,
  display_name text not null default ''::text,
  updated_at timestamp with time zone default now()
);
create table public.vendors (
  id uuid not null default gen_random_uuid(),
  name text not null,
  created_at timestamp with time zone not null default now(),
  region text not null
);
create table public.rooms (
  id uuid not null default gen_random_uuid(),
  theme_name text not null,
  created_by uuid,
  created_at timestamp with time zone not null default now(),
  vendor_id uuid not null,
  poster_path text
);
create table public.tags (
  id uuid not null default gen_random_uuid(),
  name text not null,
  type text not null default 'genre'::text,
  is_system boolean not null default true,
  created_at timestamp with time zone not null default now()
);
create table public.reviews (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null,
  group_id uuid not null,
  room_id uuid not null,
  visibility text not null default 'group'::text,
  share_token text,
  overall_rating real not null,
  one_liner character varying(100) not null,
  puzzle_quality real not null,
  story_direction real not null,
  set_device_quality real not null,
  fear real not null,
  puzzle_difficulty real not null,
  clear_difficulty real not null,
  visited_at date,
  success boolean not null,
  time_left_min integer,
  party_size integer not null,
  revisit_intent boolean not null,
  custom_genre character varying(30),
  content character varying(3000),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  has_spoiler boolean not null default false
);
create table public.review_tags (
  review_id uuid not null,
  tag_id uuid not null,
  created_at timestamp with time zone not null default now()
);
create table public.review_photos (
  id uuid not null default gen_random_uuid(),
  review_id uuid not null,
  path text not null,
  sort_order integer not null default 0,
  created_at timestamp with time zone not null default now()
);

-- ===== constraints =====
alter table public.groups add constraint groups_pkey PRIMARY KEY (id);
alter table public.groups add constraint groups_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.group_members add constraint group_members_pkey PRIMARY KEY (group_id, user_id);
alter table public.group_members add constraint group_members_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'member'::text])));
alter table public.group_members add constraint group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE;
alter table public.group_members add constraint group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id);
alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
alter table public.vendors add constraint vendors_pkey PRIMARY KEY (id);
alter table public.vendors add constraint vendors_name_region_key UNIQUE (name, region);
alter table public.rooms add constraint rooms_pkey PRIMARY KEY (id);
alter table public.rooms add constraint rooms_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.rooms add constraint rooms_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES vendors(id);
alter table public.rooms add constraint rooms_vendor_id_theme_name_key UNIQUE (vendor_id, theme_name);
alter table public.tags add constraint tags_pkey PRIMARY KEY (id);
alter table public.tags add constraint tags_type_check CHECK ((type = 'genre'::text));
alter table public.tags add constraint uq_tags_type_name UNIQUE (type, name);
alter table public.reviews add constraint reviews_pkey PRIMARY KEY (id);
alter table public.reviews add constraint reviews_share_token_key UNIQUE (share_token);
alter table public.reviews add constraint uq_reviews_user_room UNIQUE (user_id, room_id);
alter table public.reviews add constraint reviews_visibility_check CHECK ((visibility = ANY (ARRAY['group'::text, 'private'::text, 'link'::text])));
alter table public.reviews add constraint reviews_time_left_min_check CHECK (((time_left_min IS NULL) OR (time_left_min >= 0)));
alter table public.reviews add constraint reviews_party_size_check CHECK ((party_size > 0));
alter table public.reviews add constraint reviews_overall_rating_check CHECK (((overall_rating >= (1)::double precision) AND (overall_rating <= (5)::double precision)));
alter table public.reviews add constraint reviews_puzzle_quality_check CHECK (((puzzle_quality >= (1)::double precision) AND (puzzle_quality <= (5)::double precision)));
alter table public.reviews add constraint reviews_story_direction_check CHECK (((story_direction >= (1)::double precision) AND (story_direction <= (5)::double precision)));
alter table public.reviews add constraint reviews_set_device_quality_check CHECK (((set_device_quality >= (1)::double precision) AND (set_device_quality <= (5)::double precision)));
alter table public.reviews add constraint reviews_fear_check CHECK (((fear >= (1)::double precision) AND (fear <= (5)::double precision)));
alter table public.reviews add constraint reviews_puzzle_difficulty_check CHECK (((puzzle_difficulty >= (1)::double precision) AND (puzzle_difficulty <= (5)::double precision)));
alter table public.reviews add constraint reviews_clear_difficulty_check CHECK (((clear_difficulty >= (1)::double precision) AND (clear_difficulty <= (5)::double precision)));
alter table public.reviews add constraint reviews_group_id_fkey FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE;
alter table public.reviews add constraint reviews_room_id_fkey FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE;
alter table public.reviews add constraint reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id);
alter table public.review_tags add constraint review_tags_pkey PRIMARY KEY (review_id, tag_id);
alter table public.review_tags add constraint review_tags_review_id_fkey FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE;
alter table public.review_tags add constraint review_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE RESTRICT;
alter table public.review_photos add constraint review_photos_pkey PRIMARY KEY (id);
alter table public.review_photos add constraint review_photos_sort_order_check CHECK (((sort_order >= 0) AND (sort_order <= 2)));
alter table public.review_photos add constraint review_photos_review_id_fkey FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE;

-- ===== indexes =====
CREATE INDEX idx_group_members_user ON public.group_members USING btree (user_id);
CREATE INDEX idx_rooms_theme ON public.rooms USING btree (theme_name);
CREATE INDEX idx_review_tags_tag ON public.review_tags USING btree (tag_id);
CREATE INDEX idx_review_photos_review ON public.review_photos USING btree (review_id);
CREATE INDEX idx_reviews_group ON public.reviews USING btree (group_id);
CREATE INDEX idx_reviews_room ON public.reviews USING btree (room_id);
CREATE INDEX idx_reviews_user ON public.reviews USING btree (user_id);
CREATE INDEX idx_reviews_visibility ON public.reviews USING btree (visibility);
CREATE INDEX idx_reviews_rating ON public.reviews USING btree (overall_rating);

-- ===== functions =====
CREATE OR REPLACE FUNCTION public.is_group_member(p_group_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.group_members
    where group_id = p_group_id
      and user_id = auth.uid()
  );
$function$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger LANGUAGE plpgsql
AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  );
  RETURN new;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_shared_review(p_share_token text)
 RETURNS TABLE(review_id uuid, room_id uuid, vendor_id uuid, vendor_name text, theme_name text, region text, poster_path text, overall_rating smallint, one_liner text, has_spoiler boolean, puzzle_quality smallint, story_direction smallint, set_device_quality smallint, fear smallint, puzzle_difficulty smallint, clear_difficulty smallint, visited_at date, success boolean, time_left_min smallint, party_size smallint, revisit_intent boolean, custom_genre text, content text, tags text[], photo_paths text[])
 LANGUAGE sql SECURITY DEFINER
AS $function$
  SELECT
    rv.id AS review_id, rv.room_id, v.id AS vendor_id, v.name AS vendor_name, r.theme_name, v.region, r.poster_path,
    rv.overall_rating, rv.one_liner, rv.has_spoiler, rv.puzzle_quality, rv.story_direction, rv.set_device_quality,
    rv.fear, rv.puzzle_difficulty, rv.clear_difficulty, rv.visited_at, rv.success, rv.time_left_min, rv.party_size,
    rv.revisit_intent, rv.custom_genre, rv.content,
    ARRAY(SELECT t.name FROM review_tags rt JOIN tags t ON t.id = rt.tag_id WHERE rt.review_id = rv.id) AS tags,
    ARRAY(SELECT rp.path FROM review_photos rp WHERE rp.review_id = rv.id ORDER BY rp.sort_order) AS photo_paths
  FROM reviews rv
  JOIN rooms r ON r.id = rv.room_id
  JOIN vendors v ON v.id = r.vendor_id
  WHERE rv.share_token = p_share_token
    AND rv.visibility = 'link';
$function$;

-- ===== triggers =====
CREATE TRIGGER trg_reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ===== RLS =====
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.profiles enable row level security;
alter table public.vendors enable row level security;
alter table public.rooms enable row level security;
alter table public.tags enable row level security;
alter table public.reviews enable row level security;
alter table public.review_tags enable row level security;
alter table public.review_photos enable row level security;

create policy groups_select_member on public.groups as PERMISSIVE for SELECT to authenticated using (is_group_member(id));
create policy groups_insert_owner on public.groups as PERMISSIVE for INSERT to authenticated with check ((created_by = auth.uid()));
create policy groups_update_owner on public.groups as PERMISSIVE for UPDATE to authenticated using ((EXISTS ( SELECT 1 FROM group_members gm WHERE ((gm.group_id = groups.id) AND (gm.user_id = auth.uid()) AND (gm.role = 'owner'::text))))) with check ((EXISTS ( SELECT 1 FROM group_members gm WHERE ((gm.group_id = groups.id) AND (gm.user_id = auth.uid()) AND (gm.role = 'owner'::text)))));
create policy groups_delete_owner on public.groups as PERMISSIVE for DELETE to authenticated using ((EXISTS ( SELECT 1 FROM group_members gm WHERE ((gm.group_id = groups.id) AND (gm.user_id = auth.uid()) AND (gm.role = 'owner'::text)))));

create policy group_members_select_self on public.group_members as PERMISSIVE for SELECT to authenticated using ((user_id = auth.uid()));
create policy group_members_insert_owner on public.group_members as PERMISSIVE for INSERT to authenticated with check ((EXISTS ( SELECT 1 FROM group_members gm WHERE ((gm.group_id = group_members.group_id) AND (gm.user_id = auth.uid()) AND (gm.role = 'owner'::text)))));
create policy group_members_delete_owner on public.group_members as PERMISSIVE for DELETE to authenticated using ((EXISTS ( SELECT 1 FROM group_members gm WHERE ((gm.group_id = group_members.group_id) AND (gm.user_id = auth.uid()) AND (gm.role = 'owner'::text)))));

create policy profiles_select on public.profiles as PERMISSIVE for SELECT to public using (true);
create policy profiles_update_own on public.profiles as PERMISSIVE for UPDATE to public using ((auth.uid() = id));

create policy vendors_select on public.vendors as PERMISSIVE for SELECT to public using ((auth.uid() IS NOT NULL));
create policy vendors_insert on public.vendors as PERMISSIVE for INSERT to public with check ((auth.uid() IS NOT NULL));
create policy "Authenticated users can update vendors" on public.vendors as PERMISSIVE for UPDATE to authenticated using (true) with check (true);
create policy "Authenticated users can delete vendors" on public.vendors as PERMISSIVE for DELETE to authenticated using (true);

create policy rooms_select_all_auth on public.rooms as PERMISSIVE for SELECT to authenticated using (true);
create policy rooms_insert_auth on public.rooms as PERMISSIVE for INSERT to authenticated with check ((created_by = auth.uid()));
create policy rooms_update_owner on public.rooms as PERMISSIVE for UPDATE to authenticated using ((created_by = auth.uid())) with check ((created_by = auth.uid()));
create policy rooms_delete_owner on public.rooms as PERMISSIVE for DELETE to authenticated using ((created_by = auth.uid()));
create policy "Authenticated users can update rooms" on public.rooms as PERMISSIVE for UPDATE to authenticated using (true) with check (true);
create policy "Authenticated users can delete rooms" on public.rooms as PERMISSIVE for DELETE to authenticated using (true);

create policy tags_select_all_auth on public.tags as PERMISSIVE for SELECT to authenticated using (true);

create policy reviews_owner_select on public.reviews as PERMISSIVE for SELECT to authenticated using ((user_id = auth.uid()));
create policy reviews_group_select on public.reviews as PERMISSIVE for SELECT to authenticated using (((visibility = 'group'::text) AND (auth.uid() IS NOT NULL)));
create policy reviews_owner_insert on public.reviews as PERMISSIVE for INSERT to authenticated with check ((user_id = auth.uid()));
create policy reviews_owner_update on public.reviews as PERMISSIVE for UPDATE to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy reviews_owner_delete on public.reviews as PERMISSIVE for DELETE to authenticated using ((user_id = auth.uid()));

create policy review_tags_select_if_review_selectable on public.review_tags as PERMISSIVE for SELECT to authenticated using ((EXISTS ( SELECT 1 FROM reviews r WHERE ((r.id = review_tags.review_id) AND ((r.user_id = auth.uid()) OR ((r.visibility = 'group'::text) AND is_group_member(r.group_id)))))));
create policy review_tags_write_owner on public.review_tags as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM reviews r WHERE ((r.id = review_tags.review_id) AND (r.user_id = auth.uid()))))) with check ((EXISTS ( SELECT 1 FROM reviews r WHERE ((r.id = review_tags.review_id) AND (r.user_id = auth.uid())))));

create policy review_photos_select_if_review_selectable on public.review_photos as PERMISSIVE for SELECT to authenticated using ((EXISTS ( SELECT 1 FROM reviews r WHERE ((r.id = review_photos.review_id) AND ((r.user_id = auth.uid()) OR ((r.visibility = 'group'::text) AND is_group_member(r.group_id)))))));
create policy review_photos_write_owner on public.review_photos as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM reviews r WHERE ((r.id = review_photos.review_id) AND (r.user_id = auth.uid()))))) with check ((EXISTS ( SELECT 1 FROM reviews r WHERE ((r.id = review_photos.review_id) AND (r.user_id = auth.uid())))));

-- ===== storage =====
-- buckets: review-photos (public), room-posters (public)
create policy "authenticated users can upload" on storage.objects as PERMISSIVE for INSERT to authenticated with check ((bucket_id = 'review-photos'::text));
create policy "authenticated users can delete own photos" on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'review-photos'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
create policy room_posters_public_read on storage.objects as PERMISSIVE for SELECT to public using ((bucket_id = 'room-posters'::text));
create policy room_posters_auth_insert on storage.objects as PERMISSIVE for INSERT to public with check (((bucket_id = 'room-posters'::text) AND (auth.uid() IS NOT NULL)));
create policy room_posters_auth_delete on storage.objects as PERMISSIVE for DELETE to public using (((bucket_id = 'room-posters'::text) AND (auth.uid() IS NOT NULL)));
