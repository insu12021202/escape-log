-- 1) 리뷰가 달린 테마는 삭제할 수 없게 한다.
--
-- 테마 찾기 화면은 삭제 전에 리뷰 수를 세지만, 그 조회는 RLS를 거쳐서
-- 다른 사용자의 private·link 리뷰를 세지 못한다. reviews.room_id FK가
-- ON DELETE CASCADE라서 그 리뷰가 테마와 함께 지워질 수 있었다.
-- FK 검사는 RLS와 무관하게 모든 행을 보므로 RESTRICT로 바꿔 서버에서 막는다.
-- 리뷰가 없는 테마의 삭제·수정, 포스터 등록은 그대로 동작한다.
--
-- 지점(vendors): rooms.vendor_id FK는 원래 NO ACTION이다. 테마가 남은 지점은
-- 삭제되지 않으므로 리뷰까지 연쇄 삭제되는 경로가 없다. 바꾸지 않는다.
alter table public.reviews
  drop constraint reviews_room_id_fkey,
  add constraint reviews_room_id_fkey
    foreign key (room_id) references public.rooms(id) on delete restrict;

-- 2) review-photos 버킷: 내 리뷰의 사진만 올리고 지울 수 있게 한다.
--
-- 앱 경로 규칙: {reviewId}/{sortOrder}_{timestamp}.{ext} (src/shared/api/storage.ts,
-- 첫 커밋부터 같다). 첫 폴더가 내가 쓴 리뷰의 id인지 검사한다.
-- 기존 파일 경로는 바꾸지 않는다. 버킷이 Public이라 공개 URL 읽기는 이 정책과 무관하다.
-- Storage의 remove()는 DELETE와 SELECT 권한이 모두 필요하므로 SELECT 정책도 둔다.
drop policy if exists "authenticated users can upload" on storage.objects;
drop policy if exists "authenticated users can delete own photos" on storage.objects;
drop policy if exists review_photos_insert_own_review on storage.objects;
drop policy if exists review_photos_select_own_review on storage.objects;
drop policy if exists review_photos_delete_own_review on storage.objects;

create policy review_photos_insert_own_review on storage.objects
  as permissive for insert to authenticated
  with check (
    bucket_id = 'review-photos'
    and exists (
      select 1 from public.reviews r
      where r.id::text = (storage.foldername(name))[1]
        and r.user_id = auth.uid()
    )
  );

create policy review_photos_select_own_review on storage.objects
  as permissive for select to authenticated
  using (
    bucket_id = 'review-photos'
    and exists (
      select 1 from public.reviews r
      where r.id::text = (storage.foldername(name))[1]
        and r.user_id = auth.uid()
    )
  );

create policy review_photos_delete_own_review on storage.objects
  as permissive for delete to authenticated
  using (
    bucket_id = 'review-photos'
    and exists (
      select 1 from public.reviews r
      where r.id::text = (storage.foldername(name))[1]
        and r.user_id = auth.uid()
    )
  );
