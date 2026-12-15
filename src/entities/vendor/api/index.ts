import { supabase } from '@/shared/api/supabase'
import type { Vendor } from '../types'

const VENDOR_SELECT = 'id, name, region, created_at, created_by'

function toVendor(row: Record<string, unknown>): Vendor {
  return {
    id: row.id as string,
    name: row.name as string,
    region: row.region as string,
    createdAt: row.created_at as string,
    createdBy: (row.created_by as string | null) ?? null,
  }
}

/** 전체 지점 목록 조회 (이름 → 지역 정렬) */
export async function fetchVendors(): Promise<Vendor[]> {
  const { data, error } = await supabase
    .from('vendors')
    .select(VENDOR_SELECT)
    .order('name')
    .order('region')
  if (error) throw error
  return (data ?? []).map(toVendor)
}

/**
 * 지점 삭제. 테마가 남아 있으면 FK(rooms.vendor_id)가 막아 23503 오류가 난다.
 *
 * 테마와 마찬가지로 RLS는 남의 지점 삭제를 오류 없이 0건으로 돌려보낸다.
 * @returns 실제로 삭제됐으면 true, RLS에 막혀 0건이면 false
 */
export async function deleteVendor(vendorId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('vendors')
    .delete()
    .eq('id', vendorId)
    .select('id')
  if (error) throw error
  return (data ?? []).length > 0
}

/** 지점 조회 또는 생성 (이름+지역 기준) */
export async function findOrCreateVendor(name: string, region: string): Promise<Vendor> {
  const trimmedName = name.trim()
  const trimmedRegion = region.trim()

  const { data: existing, error: findErr } = await supabase
    .from('vendors')
    .select(VENDOR_SELECT)
    .eq('name', trimmedName)
    .eq('region', trimmedRegion)
    .maybeSingle()
  if (findErr) throw findErr
  if (existing) return toVendor(existing)

  const { data, error } = await supabase
    .from('vendors')
    .insert({ name: trimmedName, region: trimmedRegion })
    .select(VENDOR_SELECT)
    .single()
  if (error) throw error
  return toVendor(data)
}
