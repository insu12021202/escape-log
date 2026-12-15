-- 방문일 필수 (owner 결정 2026-12-15). 운영의 null 행은 미리 채웠다.
alter table public.reviews alter column visited_at set not null;
