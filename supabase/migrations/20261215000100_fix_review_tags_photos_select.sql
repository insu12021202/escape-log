-- review_tags·review_photos 조회 정책을 reviews 조회 규칙과 맞춘다.
--
-- 문제: 운영 reviews_group_select는 "visibility='group' AND 로그인"으로 풀려 있다
-- (Spec §5, §7: v1 그룹 = 로그인한 전체 사용자). 그런데 태그·사진 조회 정책은
-- 아직 is_group_member(r.group_id)를 요구한다. 그룹 멤버가 아닌 사용자에게는
-- 남의 리뷰는 보이지만 태그·사진이 비어 보인다.

drop policy if exists review_tags_select_if_review_selectable on public.review_tags;
create policy review_tags_select_if_review_selectable on public.review_tags
  as permissive for select to authenticated
  using (exists (
    select 1 from public.reviews r
    where r.id = review_tags.review_id
      and (r.user_id = auth.uid() or (r.visibility = 'group' and auth.uid() is not null))
  ));

drop policy if exists review_photos_select_if_review_selectable on public.review_photos;
create policy review_photos_select_if_review_selectable on public.review_photos
  as permissive for select to authenticated
  using (exists (
    select 1 from public.reviews r
    where r.id = review_photos.review_id
      and (r.user_id = auth.uid() or (r.visibility = 'group' and auth.uid() is not null))
  ));

-- get_shared_review: search_path 고정 + 비로그인 호출은 0행.
-- 링크 공유는 로그인 필수다(Spec §5, §6, §7 / 라우터 /share/:token에 meta.public 없음).
-- 반환 타입은 기존과 같다(바꾸면 create or replace가 실패한다). 변경점은 SET search_path와
-- WHERE의 auth.uid() IS NOT NULL 두 가지뿐이다.
CREATE OR REPLACE FUNCTION public.get_shared_review(p_share_token text)
 RETURNS TABLE(review_id uuid, room_id uuid, vendor_id uuid, vendor_name text, theme_name text, region text, poster_path text, overall_rating smallint, one_liner text, has_spoiler boolean, puzzle_quality smallint, story_direction smallint, set_device_quality smallint, fear smallint, puzzle_difficulty smallint, clear_difficulty smallint, visited_at date, success boolean, time_left_min smallint, party_size smallint, revisit_intent boolean, custom_genre text, content text, tags text[], photo_paths text[])
 LANGUAGE sql SECURITY DEFINER
 SET search_path = public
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
    AND rv.visibility = 'link'
    AND auth.uid() IS NOT NULL;
$function$;
