/** 방(테마) 엔티티. Spec: §4.1 */
export interface Room {
  id: string
  vendorId: string
  vendorName: string
  themeName: string
  region: string
  posterPath: string | null
  createdAt: string
  /** 등록한 사용자 id. 수정·삭제는 이 사용자만 가능하다(rooms RLS) */
  createdBy: string | null
}
