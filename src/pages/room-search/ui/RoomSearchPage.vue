<script setup lang="ts">
// RoomSearchPage — /room/search  Spec: §2.1, §4.1
import { ref, computed, watch, onMounted } from 'vue'
import { PlusIcon, XMarkIcon, CameraIcon, TrashIcon, ChevronDownIcon } from '@heroicons/vue/24/outline'
import RoomPoster from '@/entities/room/ui/RoomPoster.vue'
import { searchRooms, createRoom, updateRoomPosterPath, deleteRoom, countReviewsByRoom } from '@/entities/room/api'
import type { Room } from '@/entities/room/types'
import { fetchVendors, findOrCreateVendor, deleteVendor } from '@/entities/vendor/api'
import type { Vendor } from '@/entities/vendor/types'
import BaseSelect from '@/shared/ui/BaseSelect.vue'
import MoreMenu, { type MoreMenuItem } from '@/shared/ui/MoreMenu.vue'
import SearchInput from '@/shared/ui/SearchInput.vue'
import SkeletonBlock from '@/shared/ui/SkeletonBlock.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import { useYieldShellCta } from '@/shared/lib/shellCta'
import AppBadge from '@/shared/ui/AppBadge.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import PosterPicker from '@/shared/ui/PosterPicker.vue'
import { uploadRoomPoster, getRoomPosterUrl } from '@/shared/api/storage'
import { useToastStore } from '@/shared/model/toast'
import { ERRORS, EMPTY, TOAST, CONFIRM, COMMON } from '@/shared/lib/messages'
import { formatVisitedDate } from '@/shared/lib/date'
import { fetchReviewsByUser } from '@/entities/review/api'
import {
  LIFE_THEME_LABEL,
  getTrailMeta,
  getTrailStepColor,
  getTrailStepLabel,
  isLifeTheme,
} from '@/entities/review/lib/trail-grade'
import { useSessionStore } from '@/app/stores/session'

const toast = useToastStore()
const session = useSessionStore()

/**
 * 테마·지점의 수정·삭제는 등록한 사람만 할 수 있다(rooms/vendors RLS, 2026-12 백엔드 적용).
 * 서버는 남의 행을 오류 없이 0건으로 돌려보내므로, 화면에서도 내 것에만 메뉴를 보여 준다.
 */
function isMine(createdBy: string | null): boolean {
  const userId = session.user?.id
  return !!userId && createdBy === userId
}

/**
 * 내가 다녀온 테마 → 내 등급. 정류장 노드를 내 길 색으로 칠한다.
 * owner 결정(2026-12-15): 테마 찾기에서 내 리뷰 조회 1회 추가 허용.
 * 색은 덧붙임 정보라 조회가 실패해도 목록은 그대로 보여 준다.
 */
interface MyVisit {
  /** 정류장 점 색 — 목록 노드와 같은 5단계 색·반반 분할 */
  color: string
  /** 등급 이름 — 목록과 같은 규칙(5단계 + 재방문이면 인생테마) */
  label: string
  labelColor: string
  date: string
}
const myVisits = ref(new Map<string, MyVisit>())

async function loadMyVisits() {
  const userId = session.user?.id
  if (!userId) return
  try {
    const mine = await fetchReviewsByUser(userId)
    myVisits.value = new Map(
      mine.map((r) => [
        r.roomId,
        {
          color: getTrailStepColor(r.rating),
          label: isLifeTheme(r.rating, r.visitMeta.wouldRevisit) ? LIFE_THEME_LABEL : getTrailStepLabel(r.rating),
          labelColor: getTrailMeta(r.rating).strongToken,
          date: formatVisitedDate(r.visitedAt),
        },
      ]),
    )
  } catch (e) {
    console.error(e)
  }
}

const keyword = ref('')
const rooms = ref<Room[]>([])
const loading = ref(false)
const searchError = ref(false)

// 방 등록 폼
const vendors = ref<Vendor[]>([])
const selectedVendorId = ref('')
const isNewVendor = ref(false)
const newVendorName = ref('')
const newVendorRegion = ref('')
const newThemeName = ref('')
const posterFile = ref<File | null>(null)
const showForm = ref(false)
const registering = ref(false)
const registerError = ref<string | null>(null)

// 포스터 수정
const editingRoomId = ref<string | null>(null)
const editingPosterFile = ref<File | null>(null)
const uploadingPoster = ref(false)

async function handlePosterUpload(room: Room) {
  if (!editingPosterFile.value) return
  uploadingPoster.value = true
  try {
    const posterPath = await uploadRoomPoster(room.id, editingPosterFile.value)
    // RLS에 막히면 오류 없이 0건으로 돌아온다. 그때는 성공했다고 말하지 않는다
    if (!(await updateRoomPosterPath(room.id, posterPath))) {
      toast.error(TOAST.roomNotMine)
      return
    }
    room.posterPath = posterPath
    editingRoomId.value = null
    editingPosterFile.value = null
    toast.success(TOAST.posterSaved)
  } catch {
    toast.error(TOAST.posterUploadFailed)
  } finally {
    uploadingPoster.value = false
  }
}

function togglePosterEdit(roomId: string) {
  if (editingRoomId.value === roomId) {
    editingRoomId.value = null
    editingPosterFile.value = null
  } else {
    editingRoomId.value = roomId
    editingPosterFile.value = null
  }
}

// 행 관리는 더보기 하나로 — 포스터 바꾸기·삭제를 행마다 늘어놓지 않는다(direction §2.3)
function roomMenu(room: Room): MoreMenuItem[] {
  return [
    { key: 'poster', label: room.posterPath ? '포스터 바꾸기' : '포스터 등록', icon: CameraIcon },
    { key: 'delete', label: '테마 삭제', icon: TrashIcon, danger: true },
  ]
}

const VENDOR_MENU: MoreMenuItem[] = [{ key: 'delete', label: '지점 삭제', icon: TrashIcon, danger: true }]

function onRoomMenu(room: Room, key: string) {
  if (key === 'poster') togglePosterEdit(room.id)
  else if (key === 'delete') pendingDelete.value = { kind: 'room', room }
}

/**
 * 삭제 확인 — 되돌릴 수 없는 행동이라 앱 공용 확인 창(ConfirmDialog) 하나로 받는다.
 * 테마와 지점이 같은 창을 쓰고, 무엇을 지우는지만 바뀐다.
 */
type PendingDelete =
  | { kind: 'room'; room: Room }
  | { kind: 'store'; group: VendorGroup }

const pendingDelete = ref<PendingDelete | null>(null)

const deleteTitle = computed(() => {
  const p = pendingDelete.value
  if (!p) return ''
  return p.kind === 'room' ? CONFIRM.deleteRoom(p.room.themeName) : CONFIRM.deleteStore(p.group.vendorName)
})

const deleteMessage = computed(() =>
  pendingDelete.value?.kind === 'store' ? CONFIRM.deleteStoreMessage : CONFIRM.deleteRoomMessage,
)

function confirmDelete() {
  const p = pendingDelete.value
  pendingDelete.value = null
  if (!p) return
  if (p.kind === 'room') deleteRoomNow(p.room)
  else deleteVendorNow(p.group)
}

async function deleteRoomNow(room: Room) {
  try {
    const reviewCount = await countReviewsByRoom(room.id)
    if (reviewCount > 0) {
      toast.error(TOAST.roomHasReviewCount(reviewCount))
      return
    }
    if (!(await deleteRoom(room.id))) {
      // 0건 = RLS에 막힘 = 내가 등록한 테마가 아니다 (리뷰가 달린 경우는 아래 FK 오류)
      toast.error(TOAST.roomDeleteNotMine)
      return
    }
    rooms.value = rooms.value.filter((r) => r.id !== room.id)
    if (editingRoomId.value === room.id) editingRoomId.value = null
    toast.success(TOAST.roomDeleted)
  } catch (e) {
    // 위 리뷰 수는 RLS에 가려 남의 비공개 리뷰를 세지 못한다.
    // 그 경우 서버 FK(reviews.room_id, RESTRICT)가 23503으로 막는다
    toast.error(isForeignKeyViolation(e) ? TOAST.roomHasReviews : TOAST.roomDeleteFailed)
  }
}

function handleDeleteVendor(group: VendorGroup) {
  // 테마가 남은 지점은 FK(rooms.vendor_id, NO ACTION)가 막는다. 확인 창 전에 미리 알린다.
  // 남의 테마는 내가 정리할 수 없으니 "먼저 정리해 주세요"라고 하지 않는다
  if (group.rooms.length) {
    toast.error(
      group.rooms.every((r) => isMine(r.createdBy)) ? TOAST.storeHasRooms : TOAST.storeHasOthersRooms,
    )
    return
  }
  pendingDelete.value = { kind: 'store', group }
}

async function deleteVendorNow(group: VendorGroup) {
  try {
    if (!(await deleteVendor(group.vendorId))) {
      // 0건 = RLS에 막힘 = 내가 등록한 지점이 아니다.
      // 테마가 달린 지점은 0건이 아니라 FK 오류(23503)로 돌아온다(아래 catch)
      toast.error(TOAST.storeDeleteNotMine)
      return
    }
    vendors.value = vendors.value.filter((v) => v.id !== group.vendorId)
    toast.success(TOAST.storeDeleted)
  } catch (e) {
    toast.error(isForeignKeyViolation(e) ? TOAST.storeHasRooms : TOAST.storeDeleteFailed)
  }
}

/** Postgres 23503: 참조하는 행이 남아 있어 삭제가 막힘 */
function isForeignKeyViolation(e: unknown): boolean {
  return (e as { code?: string } | null)?.code === '23503'
}

// 지점별 그룹핑
interface VendorGroup {
  vendorId: string
  vendorName: string
  region: string
  /** 지점을 등록한 사용자 id. 목록에 없는 지점(테마로만 아는 경우)은 알 수 없어 null */
  createdBy: string | null
  rooms: Room[]
}

// 데이터가 아예 없을 때(검색어 없음)와 검색 결과가 없을 때를 구분한다
const isSearching = computed(() => keyword.value.trim().length > 0)
const isEmpty = computed(() => !loading.value && !searchError.value && groupedRooms.value.length === 0)

const groupedRooms = computed<VendorGroup[]>(() => {
  const map = new Map<string, VendorGroup>()

  // 모든 지점을 빈 그룹으로 먼저 등록
  for (const v of vendors.value) {
    map.set(v.id, { vendorId: v.id, vendorName: v.name, region: v.region, createdBy: v.createdBy, rooms: [] })
  }

  // 방을 해당 지점 그룹에 추가
  for (const room of rooms.value) {
    let group = map.get(room.vendorId)
    if (!group) {
      group = {
        vendorId: room.vendorId,
        vendorName: room.vendorName,
        region: room.region,
        createdBy: null,
        rooms: [],
      }
      map.set(room.vendorId, group)
    }
    group.rooms.push(room)
  }

  // 검색 중이면 매칭 결과가 있는 그룹만 표시
  if (keyword.value.trim()) {
    return [...map.values()].filter((g) => g.rooms.length > 0)
  }

  return [...map.values()]
})

const themeCount = computed(() => groupedRooms.value.reduce((n, g) => n + g.rooms.length, 0))
const visitedCount = computed(() =>
  groupedRooms.value.reduce((n, g) => n + g.rooms.filter((r) => myVisits.value.has(r.id)).length, 0),
)

const collapsedVendors = ref(new Set<string>())

/** 행마다 내 방문 정보를 한 번만 찾는다 */
function withVisits(list: Room[]) {
  return list.map((room) => ({ room, visit: myVisits.value.get(room.id) }))
}

function toggleVendor(vendorId: string) {
  const next = new Set(collapsedVendors.value)
  if (next.has(vendorId)) next.delete(vendorId)
  else next.add(vendorId)
  collapsedVendors.value = next
}

const vendorOptions = computed(() => [
  { value: '', label: '지점을 선택해 주세요' },
  ...vendors.value.map((v) => ({ value: v.id, label: `${v.name} (${v.region})` })),
])

// 다시 시도·테마 등록이 보이면 셸 리뷰 쓰기를 낮춘다
useYieldShellCta(() => searchError.value || isEmpty.value || showForm.value)

onMounted(async () => {
  loadMyVisits()
  vendors.value = await fetchVendors()
})

async function doSearch() {
  loading.value = true
  searchError.value = false
  try {
    rooms.value = await searchRooms(keyword.value)
  } catch (e) {
    console.error(e)
    searchError.value = true
  } finally {
    loading.value = false
  }
}

// 입력할 때마다 검색 (debounce 없이 단순하게)
let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(keyword, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(doSearch, 300)
})

// 초기 로드
doSearch()

async function submitNewRoom() {
  const vendorName = isNewVendor.value ? newVendorName.value.trim() : ''
  const vendorRegion = isNewVendor.value ? newVendorRegion.value.trim() : ''
  const hasVendor = isNewVendor.value ? (!!vendorName && !!vendorRegion) : !!selectedVendorId.value

  if (!hasVendor || !newThemeName.value.trim()) {
    registerError.value = isNewVendor.value
      ? ERRORS.registerRoomNewVendorRequired
      : ERRORS.registerRoomRequired
    return
  }
  registering.value = true
  registerError.value = null
  try {
    let vendorId: string
    if (isNewVendor.value) {
      const vendor = await findOrCreateVendor(vendorName, vendorRegion)
      vendorId = vendor.id
      if (!vendors.value.find((v) => v.id === vendor.id)) {
        vendors.value.push(vendor)
      }
    } else {
      vendorId = selectedVendorId.value
    }

    const created = await createRoom({
      vendorId,
      themeName: newThemeName.value.trim(),
    })

    if (posterFile.value) {
      try {
        const posterPath = await uploadRoomPoster(created.id, posterFile.value)
        await updateRoomPosterPath(created.id, posterPath)
        created.posterPath = posterPath
      } catch (err) {
        console.error('포스터 업로드 실패:', err)
        toast.error(TOAST.posterUploadFailed)
      }
    }

    rooms.value = [created, ...rooms.value]
    newThemeName.value = ''
    posterFile.value = null
    selectedVendorId.value = ''
    newVendorName.value = ''
    newVendorRegion.value = ''
    isNewVendor.value = false
    showForm.value = false
    toast.success(TOAST.roomAdded)
  } catch (e) {
    console.error(e)
    registerError.value = ERRORS.registerRoom
  } finally {
    registering.value = false
  }
}
</script>

<template>
  <div class="room-search">
    <!-- 제목과 등록 버튼이 한 줄, 요약 숫자는 그 아래 전체 폭을 쓴다.
         버튼 옆 좁은 칸에 숫자를 넣으면 360 폭에서 "다녀온 / 6개"처럼 낱말 중간이 끊겼다 -->
    <header class="room-search__head">
      <h1 class="page-title room-search__title">테마 찾기</h1>
      <!-- 셀 것이 없으면 숫자를 지운다. "지점 0곳"은 아래 빈 상태 문구와 같은 말을 거짓 숫자로 되풀이한다.
           자리는 그대로 비워 둬(visibility) 결과가 바뀔 때 제목 아래가 들썩이지 않게 한다.
           그래도 넘치면 숫자 덩어리 사이(·)에서만 줄이 바뀌게 덩어리마다 nowrap -->
      <p class="room-search__sub tnum" :class="{ 'is-hidden': loading || searchError || isEmpty }">
        <!-- 덩어리 사이 공백은 {{ ' ' }}로 남긴다. 줄바꿈 공백은 템플릿 컴파일러가 지운다 -->
        <span class="room-search__sub-item">지점 {{ groupedRooms.length }}곳 ·</span>{{ ' ' }}
        <span class="room-search__sub-item">테마 {{ themeCount }}개<template v-if="visitedCount"> ·</template></span>
        <template v-if="visitedCount">{{ ' ' }}<span class="room-search__sub-item">다녀온 {{ visitedCount }}개</span></template>
      </p>
      <AppButton
        v-if="!isEmpty || showForm"
        class="room-search__register"
        variant="secondary"
        size="sm"
        :aria-expanded="showForm"
        aria-controls="room-register-form"
        @click="showForm = !showForm"
      >
        <XMarkIcon v-if="showForm" class="room-search__btn-icon" aria-hidden="true" />
        <PlusIcon v-else class="room-search__btn-icon" aria-hidden="true" />
        {{ showForm ? COMMON.close : '테마 등록' }}
      </AppButton>
    </header>

    <!-- 테마 등록 -->
    <form
      v-if="showForm"
      id="room-register-form"
      class="room-search__form"
      @submit.prevent="submitNewRoom"
    >
      <h2 class="room-search__form-title">새 테마 등록</h2>
      <div class="room-search__field">
        <p class="room-search__label">지점</p>
        <template v-if="!isNewVendor">
          <BaseSelect v-model="selectedVendorId" :options="vendorOptions" variant="input" aria-label="지점" />
          <button type="button" class="room-search__link-btn" @click="isNewVendor = true">
            + 새 지점 직접 입력
          </button>
        </template>
        <template v-else>
          <div class="room-search__row">
            <input
              v-model="newVendorName"
              class="room-search__input"
              type="text"
              aria-label="지점명"
              placeholder="지점명 (예: 키이스케이프)"
            />
            <input
              v-model="newVendorRegion"
              class="room-search__input room-search__input--short"
              type="text"
              aria-label="지역"
              placeholder="지역 (예: 홍대)"
            />
          </div>
          <button type="button" class="room-search__link-btn" @click="isNewVendor = false; newVendorName = ''; newVendorRegion = ''">
            기존 지점에서 선택
          </button>
        </template>
      </div>
      <div class="room-search__field">
        <label class="room-search__label" for="room-theme-input">테마명</label>
        <input
          id="room-theme-input"
          v-model="newThemeName"
          class="room-search__input"
          type="text"
          placeholder="예) 셜록홈즈: 마지막 사건"
        />
      </div>
      <div class="room-search__field">
        <p class="room-search__label">포스터 (선택)</p>
        <PosterPicker v-model="posterFile" :disabled="registering" />
      </div>
      <p v-if="registerError" class="room-search__error" role="alert">{{ registerError }}</p>
      <AppButton type="submit" block :loading="registering">테마 등록</AppButton>
    </form>

    <SearchInput
      v-if="!isEmpty || isSearching"
      v-model="keyword"
      class="room-search__search"
      label="테마 검색"
      placeholder="지점명, 테마명, 지역으로 검색"
    />

    <!-- 결과 -->
    <div v-if="loading" class="room-search__groups" aria-busy="true">
      <!-- 골격은 실제 행 모양(지점 머리 + 포스터 2:3 + 이름)을 따른다 -->
      <div v-for="i in 4" :key="i" class="room-search__group room-search__group--skeleton">
        <div class="room-search__skel-head">
          <SkeletonBlock width="45%" height="var(--text-lg)" />
          <SkeletonBlock width="20%" height="var(--text-sm)" />
        </div>
        <div v-for="j in 2" :key="j" class="room-search__skel-row">
          <SkeletonBlock class="room-search__skel-poster" width="var(--row-poster)" height="auto" />
          <div class="room-search__skel-text">
            <SkeletonBlock width="40%" height="var(--text-md)" />
            <SkeletonBlock v-if="j === 1" width="var(--space-16)" height="var(--text-sm)" />
          </div>
        </div>
      </div>
    </div>
    <StateBlock
      v-else-if="searchError"
      kind="error"
      :title="ERRORS.loadRoomsTitle"
      :description="ERRORS.retryLater"
    >
      <AppButton @click="doSearch">{{ COMMON.retry }}</AppButton>
    </StateBlock>
    <div v-else-if="groupedRooms.length" class="room-search__groups">
      <section v-for="group in groupedRooms" :key="group.vendorId" class="room-search__group">
        <!-- 지점 머리: 접기 + 지점 삭제 -->
        <!-- 지점 = 출발점, 테마 = 정류장: 한 지점을 길 위의 정류장 줄로 읽히게 한다 -->
        <div
          class="room-search__group-header"
          :class="{ 'has-route': group.rooms.length > 0 && !collapsedVendors.has(group.vendorId) }"
        >
          <button
            type="button"
            class="room-search__group-toggle"
            :aria-expanded="!collapsedVendors.has(group.vendorId)"
            @click="toggleVendor(group.vendorId)"
          >
            <span class="room-search__group-title">
              <span class="room-search__group-name">{{ group.vendorName }}</span>
              <AppBadge v-if="group.region" size="sm" class="room-search__group-region">{{ group.region }}</AppBadge>
              <span class="room-search__group-meta tnum">테마 {{ group.rooms.length }}개</span>
            </span>
            <ChevronDownIcon
              class="room-search__group-chevron"
              :class="{ 'room-search__group-chevron--collapsed': collapsedVendors.has(group.vendorId) }"
              aria-hidden="true"
            />
          </button>
          <!-- 지점 관리는 등록한 사람만 — 남의 지점에는 메뉴를 내지 않는다 -->
          <MoreMenu
            v-if="isMine(group.createdBy)"
            class="room-search__row-btn"
            :label="`${group.vendorName} 지점 더보기`"
            :items="VENDOR_MENU"
            @select="handleDeleteVendor(group)"
          />
        </div>

        <!-- 테마 목록 -->
        <ul v-if="!collapsedVendors.has(group.vendorId)" class="room-search__themes">
          <li
            v-for="{ room, visit } in withVisits(group.rooms)"
            :key="room.id"
            class="room-search__theme-item"
            :class="{ 'is-visited': visit }"
            :style="visit ? { '--stop-color': visit.color } : undefined"
          >
            <!-- 정류장 점·레일은 테마 행이 기준이다. 아래 편집 패널이 열려도 점이 따라 내려가지 않는다.
                 다녀온 테마는 내 등급 색(경계 단계는 반반), 아직이면 빈 점 -->
            <div class="room-search__theme-row">
              <RoomPoster
                :src="room.posterPath ? getRoomPosterUrl(room.posterPath) : null"
                :alt="`${room.themeName} 포스터`"
                size="sm"
                :placeholder="room.themeName.slice(0, 1)"
              />
              <span class="room-search__theme-text">
                <span class="room-search__theme-name">{{ room.themeName }}</span>
                <span v-if="visit" class="room-search__theme-visit tnum">
                  <span class="room-search__theme-grade" :style="{ color: visit.labelColor }">{{ visit.label }}</span>
                  · {{ visit.date }}
                </span>
              </span>
              <!-- 테마 관리도 등록한 사람만 -->
              <MoreMenu
                v-if="isMine(room.createdBy)"
                class="room-search__row-btn"
                :label="`${room.themeName} 더보기`"
                :items="roomMenu(room)"
                @select="onRoomMenu(room, $event)"
              />
            </div>
            <div v-if="editingRoomId === room.id" class="room-search__poster-edit">
              <PosterPicker
                v-model="editingPosterFile"
                :existing-url="room.posterPath ? getRoomPosterUrl(room.posterPath) : null"
                :disabled="uploadingPoster"
              />
              <div class="room-search__poster-actions">
                <AppButton variant="secondary" :disabled="uploadingPoster" @click="togglePosterEdit(room.id)">
                  취소
                </AppButton>
                <AppButton
                  :disabled="!editingPosterFile"
                  :loading="uploadingPoster"
                  @click="handlePosterUpload(room)"
                >
                  포스터 저장
                </AppButton>
              </div>
            </div>
          </li>
        </ul>
      </section>
    </div>
    <StateBlock
      v-else-if="isSearching"
      kind="search"
      :title="EMPTY.noSearchTitle"
      :description="EMPTY.noSearchRoomMessage"
    >
      <AppButton v-if="!showForm" @click="showForm = true">테마 등록</AppButton>
    </StateBlock>
    <StateBlock
      v-else
      :title="EMPTY.noRoomsTitle"
      :description="EMPTY.noRoomsMessage"
    >
      <AppButton v-if="!showForm" @click="showForm = true">테마 등록</AppButton>
    </StateBlock>

    <!-- 삭제 확인 — 테마·지점이 같은 공용 확인 창을 쓴다 -->
    <ConfirmDialog
      :visible="!!pendingDelete"
      :title="deleteTitle"
      :message="deleteMessage"
      :confirm-label="COMMON.delete"
      variant="danger"
      @confirm="confirmDelete"
      @cancel="pendingDelete = null"
    />
  </div>
</template>

<style scoped>
.room-search {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* 제목·버튼 한 줄 + 요약 숫자 전체 폭 한 줄. 위 여백은 내 기록 화면 머리와 맞춘다 */
.room-search__head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  /* 첫 줄은 버튼이 없을 때(빈 상태·검색 결과 없음)도 버튼 높이를 지킨다.
     안 그러면 결과 없는 검색어를 치는 순간 제목과 입력 중인 검색창이 위로 튄다 */
  grid-template-rows: minmax(var(--control-height-sm), auto) auto;
  grid-template-areas:
    'title action'
    'sub   sub';
  align-items: center;
  column-gap: var(--space-3);
  padding-top: var(--space-2);
}

/* 제목과 버튼은 첫 줄 세로 가운데에 나란히, 요약 줄은 바로 아래에 둔다.
   제목 줄 상자 아래 여백이 이미 있어 margin을 더하면 둘이 떨어져 보인다 */
.room-search__title {
  grid-area: title;
  min-width: 0;
}

/* 머리의 보조 버튼은 작게(sm 40px) — 제목보다 위로 튀어나와 무거워 보이지 않게.
   보이는 높이만 줄이고 누르는 영역은 위아래로 넓혀 44px(--touch-min)을 지킨다 */
.room-search__register {
  grid-area: action;
}

.room-search__register::after {
  content: '';
  position: absolute;
  inset: calc((var(--control-height-sm) - var(--touch-min)) / 2) 0;
}

.room-search__register .room-search__btn-icon {
  width: var(--icon-xs);
  height: var(--icon-xs);
}

.room-search__sub.is-hidden {
  visibility: hidden;
}

.room-search__sub {
  grid-area: sub;
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.room-search__sub-item {
  white-space: nowrap;
}


.room-search__btn-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}

/* ── 등록 폼 ── */
.room-search__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-5);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.room-search__form-title {
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.room-search__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.room-search__label {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
}

.room-search__row {
  display: flex;
  gap: var(--space-2);
}

.room-search__input {
  flex: 1;
  min-width: 0;
  height: var(--control-height);
  padding: 0 var(--space-4);
  border: 1px solid var(--color-control-border);
  border-radius: var(--control-radius);
  background: var(--color-surface);
  font-size: var(--text-md);
  color: var(--color-text);
}

.room-search__input::placeholder {
  color: var(--color-text-muted);
}

.room-search__input:focus {
  outline: none;
  border-color: var(--brand-500);
  box-shadow: var(--control-focus-ring);
}

/* 세로 flex(.room-search__field) 안에서는 flex-basis 0이 height를 이겨 입력이 찌그러져요 */
.room-search__field > .room-search__input {
  flex: none;
}

.room-search__input--short {
  flex: 0 0 var(--region-input-width);
}

.room-search__link-btn {
  align-self: flex-start;
  min-height: var(--touch-min);
  padding: 0;
  border: none;
  background: none;
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--brand-600);
  cursor: pointer;
}

.room-search__error {
  font-size: var(--text-sm);
  color: var(--color-error);
}

/* ── 결과: 지점 묶음 ── */
.room-search__groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.room-search__group {
  /* 정류장 레일 — 왼쪽 거터에 지점(출발점) → 테마(정류장) 노드를 잇는다 */
  --stop: var(--node-size-sm);
  --start: calc(var(--node-size-sm) + var(--space-1));
  --gutter: calc(var(--stop) + var(--space-3));
  /* 포스터는 훑어볼 때 테마를 알아보는 단서 — 목록 카드와 같은 크기 */
  --row-poster: var(--thumb-width);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.room-search__group--skeleton {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
}

/* 골격도 실제와 같은 거터 — 불러온 뒤 내용이 옆으로 튀지 않게, 레일 자리는 흐린 막대로 */
.room-search__skel-head,
.room-search__skel-row {
  margin-left: var(--gutter);
}

.room-search__skel-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.room-search__group--skeleton::before {
  content: '';
  position: absolute;
  top: var(--space-5);
  bottom: var(--space-5);
  left: calc(var(--space-4) + var(--stop) / 2 - var(--rail-w) / 2);
  width: var(--rail-w);
  border-radius: var(--radius-pill);
  background: var(--ink-100);
}

.room-search__group-header {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding-left: var(--gutter);
}

/* 출발점 노드 — 지점명 첫 줄 가운데. 브랜드색 채움으로 "여기서 출발"을 말한다 */
.room-search__group-header::before {
  content: '';
  position: absolute;
  z-index: 1;
  left: calc(var(--stop) / 2 - var(--start) / 2);
  top: calc(var(--space-2) + var(--text-lg) * var(--leading-normal) / 2 - var(--start) / 2);
  width: var(--start);
  height: var(--start);
  border-radius: var(--radius-pill);
  background: var(--brand-500);
  box-shadow: 0 0 0 var(--node-ring-w) var(--color-surface);
}

.room-search__group-header.has-route::after {
  content: '';
  position: absolute;
  left: calc(var(--stop) / 2 - var(--rail-w) / 2);
  top: calc(var(--space-2) + var(--text-lg) * var(--leading-normal) / 2);
  bottom: 0;
  width: var(--rail-w);
  background: var(--color-border-strong);
}

.room-search__group-title {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
  min-width: 0;
}

.room-search__group-toggle {
  flex: 1;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  min-height: var(--touch-min);
  padding: var(--space-2) 0;
  border: none;
  background: none;
  text-align: left;
  cursor: pointer;
}

/* 지점명은 한 줄을 다 쓰고, 지역 배지는 "테마 N개"와 같은 둘째 줄에 둔다.
   이름 옆에 배지를 붙이면 좁은 폭에서 배지만 홀로 다음 줄로 떨어져 머리가 세 줄이 됐다 */
.room-search__group-name {
  flex-basis: 100%;
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.room-search__group-meta {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.room-search__group-region {
  flex: none;
  align-self: center;
}

/* 오른쪽 끝 아이콘 버튼은 안쪽 여백만큼 밀어 시각 가장자리를 왼쪽과 맞춘다.
   더보기 버튼만 당긴다 — 내가 등록한 것이 아니라 버튼이 없는 행에서
   마지막 요소(셰브런·테마 이름)가 대신 당겨지면 안 된다 */
.room-search__group-header > .room-search__row-btn,
.room-search__theme-row > .room-search__row-btn {
  margin-right: calc(var(--space-3) * -1);
}

.room-search__group-chevron {
  flex: none;
  align-self: center;
  width: var(--icon-sm);
  height: var(--icon-sm);
  margin-left: auto;
  color: var(--color-text-muted);
  transition: transform var(--transition-fast);
}

.room-search__group-chevron--collapsed {
  transform: rotate(-90deg);
}

.room-search__themes {
  list-style: none;
  padding-left: var(--gutter);
}

/* 레일·정류장 노드는 테마 행이 기준이다. 행 아래로 편집 패널이 열려도 노드가 따라 내려가지 않는다.
   레일은 ::before(먼저 그림), 노드는 ::after(위에 덮음) — 노드가 레일을 가린다 */
.room-search__theme-row::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(var(--gutter) * -1 + var(--stop) / 2 - var(--rail-w) / 2);
  width: var(--rail-w);
  background: var(--color-border-strong);
}

/* 마지막 정류장 아래로는 길이 없다 — 노드 중심에서 끊는다 */
.room-search__theme-item:last-child .room-search__theme-row::before {
  bottom: 50%;
}

/* 열린 편집 패널 구간에도 레일을 이어 그린다(마지막 정류장은 제외) */
.room-search__poster-edit::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(var(--gutter) * -1 + var(--stop) / 2 - var(--rail-w) / 2);
  width: var(--rail-w);
  background: var(--color-border-strong);
}

.room-search__theme-item:last-child .room-search__poster-edit::before {
  display: none;
}

.room-search__theme-row::after {
  content: '';
  position: absolute;
  top: 50%;
  left: calc(var(--gutter) * -1 + var(--stop) / 2);
  width: var(--stop);
  height: var(--stop);
  border-radius: var(--radius-pill);
  /* 아직 안 간 정류장은 빈 점 — 레일(border-strong)보다 한 단계 진한 테두리 */
  background: var(--color-surface);
  box-shadow:
    inset 0 0 0 var(--rail-w) var(--color-control-border),
    0 0 0 var(--node-ring-w) var(--color-surface);
  transform: translate(-50%, -50%);
}

/* 다녀온 정류장은 내 등급 색으로 채운 큰 점 — 목록 노드와 같은 크기·색·반반 분할.
   간 곳 = 큰 색 점, 안 간 곳 = 작은 빈 점 */
.room-search__theme-item.is-visited .room-search__theme-row::after {
  width: var(--node-size);
  height: var(--node-size);
  background: var(--stop-color);
  background-origin: border-box;
  background-repeat: no-repeat;
  box-shadow: 0 0 0 var(--node-ring-w) var(--color-surface);
}

.room-search__skel-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.room-search__skel-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.room-search__skel-poster {
  aspect-ratio: 2 / 3;
}

.room-search__theme-item {
  position: relative;
}

/* 구분선은 이름 시작점부터 — 레일을 끊지 않는다 */
.room-search__theme-item + .room-search__theme-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: calc(var(--row-poster) + var(--space-3));
  right: 0;
  height: 1px;
  background: var(--color-border);
}

.room-search__theme-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--control-height-lg);
  padding: var(--space-1) 0;
}


.room-search__theme-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.room-search__theme-visit {
  font-size: var(--text-sm);
  color: var(--color-text-sub);
}

.room-search__theme-grade {
  font-weight: var(--weight-bold);
}

.room-search__theme-name {
  /* 긴 테마명이 마지막 낱말 하나만 다음 줄로 떨어지지 않게 */
  text-wrap: pretty;
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.room-search__poster-actions {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: var(--space-2);
}

.room-search__poster-edit {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: 0 var(--space-2) var(--space-4) 0;
}

/* 행 더보기는 조용하게 — 늘 보이되(발견성) 흐린 색 */
.room-search__row-btn {
  color: var(--color-text-muted);
}

@media (min-width: 1024px) {
  /* 내 기록 화면과 같은 머리 여백(위 space-4, 아래 space-8) */
  .room-search__head {
    padding-top: var(--space-4);
    margin-bottom: var(--space-4);
  }

  /* 데스크톱 위계: 지점명(xl) > 테마명(lg) */
  .room-search__group-name {
    font-size: var(--text-xl);
  }

  .room-search__theme-name {
    font-size: var(--text-lg);
  }

  /* 지점 묶음 2열 — 행 우선(왼→오, 위→아래)으로 읽히게 grid. 높이가 다르면 위에 붙인다 */
  .room-search__groups {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: var(--space-4);
  }

  .room-search__form {
    max-width: var(--form-max);
    padding: var(--space-6);
  }
}
</style>
