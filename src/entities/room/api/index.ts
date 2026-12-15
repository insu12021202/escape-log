import { supabase } from '@/shared/api/supabase'
import type { Room } from '../types'

const ROOM_SELECT =
  'id, vendor_id, theme_name, poster_path, created_at, created_by, vendors(id, name, region)'

/** DB 행 → Room 엔티티 변환 (vendors JOIN 포함) */
function toRoom(row: Record<string, unknown>): Room {
  const vendor = row.vendors as { id: string; name: string; region: string } | null
  return {
    id: row.id as string,
    vendorId: row.vendor_id as string,
    vendorName: vendor?.name ?? '',
    themeName: row.theme_name as string,
    region: vendor?.region ?? '',
    posterPath: (row.poster_path as string | null) ?? null,
    createdAt: row.created_at as string,
    createdBy: (row.created_by as string | null) ?? null,
  }
}

/** 전체 방 목록 조회 (리뷰 목록 등에서 room map 구축용) */
export async function fetchAllRooms(): Promise<Room[]> {
  const { data, error } = await supabase
    .from('rooms')
    .select(ROOM_SELECT)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map(toRoom)
}

/** 키워드로 방 검색 (지점명·테마명·지역). Spec: §4.2 */
export async function searchRooms(keyword: string): Promise<Room[]> {
  const q = keyword.trim()
  if (!q) return fetchAllRooms()

  const allRooms = await fetchAllRooms()
  const lowerQ = q.toLowerCase()
  return allRooms.filter(
    (r) =>
      r.vendorName.toLowerCase().includes(lowerQ) ||
      r.themeName.toLowerCase().includes(lowerQ) ||
      r.region.toLowerCase().includes(lowerQ),
  )
}

/** 지점별 방 목록 조회 (캐스케이딩 선택용) */
export async function fetchRoomsByVendor(vendorId: string): Promise<Room[]> {
  const { data, error } = await supabase
    .from('rooms')
    .select(ROOM_SELECT)
    .eq('vendor_id', vendorId)
    .order('theme_name')
  if (error) throw error
  return (data ?? []).map(toRoom)
}

/** 새 방 등록 (지역은 vendor에 포함). Spec: §4.2 */
export async function createRoom(params: {
  vendorId: string
  themeName: string
}): Promise<Room> {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('rooms')
    .insert({
      vendor_id: params.vendorId,
      theme_name: params.themeName,
      created_by: user?.id,
    })
    .select(ROOM_SELECT)
    .single()
  if (error) throw error
  return toRoom(data)
}

/** 해당 방에 연결된 리뷰 수 조회 */
export async function countReviewsByRoom(roomId: string): Promise<number> {
  const { count, error } = await supabase
    .from('reviews')
    .select('id', { count: 'exact', head: true })
    .eq('room_id', roomId)
  if (error) throw error
  return count ?? 0
}

/**
 * 방 삭제. 리뷰가 달려 있으면 FK(reviews.room_id, RESTRICT)가 막아 23503 오류가 난다.
 *
 * RLS(rooms_delete_owner)는 내가 등록하지 않은 테마를 오류 없이 0건 삭제로 돌려보낸다.
 * 지운 행을 돌려받아 실제로 지워졌는지 호출 쪽이 판단하게 한다.
 * @returns 실제로 삭제됐으면 true, RLS에 막혀 0건이면 false
 */
export async function deleteRoom(roomId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('rooms')
    .delete()
    .eq('id', roomId)
    .select('id')
  if (error) throw error
  return (data ?? []).length > 0
}

/**
 * 방 포스터 경로 업데이트.
 * @returns 실제로 수정됐으면 true, RLS(rooms_update_owner)에 막혀 0건이면 false
 */
export async function updateRoomPosterPath(roomId: string, posterPath: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('rooms')
    .update({ poster_path: posterPath })
    .eq('id', roomId)
    .select('id')
  if (error) throw error
  return (data ?? []).length > 0
}
