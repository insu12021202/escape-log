/** 지점(방탈출 카페) 엔티티. 지점+지역 = 하나의 매장 */
export interface Vendor {
  id: string
  name: string
  region: string
  createdAt: string
  /** 등록한 사용자 id. 수정·삭제는 이 사용자만 가능하다(vendors RLS) */
  createdBy: string | null
}
