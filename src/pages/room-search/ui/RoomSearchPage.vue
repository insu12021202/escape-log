<script setup lang="ts">
// RoomSearchPage — /room/search  Spec: §2.1, §4.1
import { ref, computed, watch, onMounted } from 'vue'
import { PlusIcon, XMarkIcon, CameraIcon, TrashIcon, ChevronDownIcon } from '@heroicons/vue/24/outline'
import { searchRooms, createRoom, updateRoomPosterPath, deleteRoom, countReviewsByRoom, countReviewsByVendor } from '@/entities/room/api'
import type { Room } from '@/entities/room/types'
import { fetchVendors, findOrCreateVendor, deleteVendor } from '@/entities/vendor/api'
import type { Vendor } from '@/entities/vendor/types'
import BaseSelect from '@/shared/ui/BaseSelect.vue'
import AppSpinner from '@/shared/ui/AppSpinner.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import PosterPicker from '@/shared/ui/PosterPicker.vue'
import { uploadRoomPoster, getRoomPosterUrl } from '@/shared/api/storage'
import { useToastStore } from '@/shared/model/toast'
import { ERRORS, EMPTY, TOAST } from '@/shared/lib/messages'

const toast = useToastStore()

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
    await updateRoomPosterPath(room.id, posterPath)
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

async function handleDeleteRoom(room: Room) {
  if (!confirm(`'${room.themeName}' 테마를 삭제할까요?`)) return
  try {
    const reviewCount = await countReviewsByRoom(room.id)
    if (reviewCount > 0) {
      toast.error(`리뷰 ${reviewCount}개가 연결돼 있어 삭제할 수 없어요`)
      return
    }
    await deleteRoom(room.id)
    rooms.value = rooms.value.filter((r) => r.id !== room.id)
    if (editingRoomId.value === room.id) editingRoomId.value = null
    toast.success(TOAST.roomDeleted)
  } catch {
    toast.error(TOAST.roomDeleteFailed)
  }
}

async function handleDeleteVendor(group: VendorGroup) {
  const msg = group.rooms.length
    ? `'${group.vendorName}' 지점과 테마 ${group.rooms.length}개를 모두 삭제할까요?`
    : `'${group.vendorName}' 지점을 삭제할까요?`
  if (!confirm(msg)) return
  try {
    const reviewCount = await countReviewsByVendor(group.vendorId)
    if (reviewCount > 0) {
      toast.error(`리뷰 ${reviewCount}개가 연결돼 있어 삭제할 수 없어요`)
      return
    }
    await deleteVendor(group.vendorId)
    rooms.value = rooms.value.filter((r) => r.vendorId !== group.vendorId)
    vendors.value = vendors.value.filter((v) => v.id !== group.vendorId)
    toast.success(TOAST.storeDeleted)
  } catch {
    toast.error(TOAST.storeDeleteFailed)
  }
}

// 지점별 그룹핑
interface VendorGroup {
  vendorId: string
  vendorName: string
  region: string
  rooms: Room[]
}

const groupedRooms = computed<VendorGroup[]>(() => {
  const map = new Map<string, VendorGroup>()

  // 모든 지점을 빈 그룹으로 먼저 등록
  for (const v of vendors.value) {
    map.set(v.id, { vendorId: v.id, vendorName: v.name, region: v.region, rooms: [] })
  }

  // 방을 해당 지점 그룹에 추가
  for (const room of rooms.value) {
    let group = map.get(room.vendorId)
    if (!group) {
      group = { vendorId: room.vendorId, vendorName: room.vendorName, region: room.region, rooms: [] }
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

const collapsedVendors = ref(new Set<string>())

function toggleVendor(vendorId: string) {
  const next = new Set(collapsedVendors.value)
  if (next.has(vendorId)) next.delete(vendorId)
  else next.add(vendorId)
  collapsedVendors.value = next
}

const vendorOptions = computed(() => [
  { value: '', label: '지점을 선택하세요' },
  ...vendors.value.map((v) => ({ value: v.id, label: `${v.name} (${v.region})` })),
])

onMounted(async () => {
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
      ? '지점명, 지역, 테마명을 모두 입력해 주세요'
      : '지점을 선택하고 테마명을 입력해 주세요'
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
    registerError.value = '테마를 등록하지 못했어요. 잠시 후 다시 시도해 주세요'
  } finally {
    registering.value = false
  }
}
</script>

<template>
  <div class="room-search">
    <h1 class="page-title">테마 찾기</h1>

    <!-- 검색 입력 + 등록 버튼 -->
    <div class="room-search__toolbar">
      <input
        v-model="keyword"
        class="room-search__input"
        type="text"
        placeholder="지점명, 테마명, 지역으로 검색"
      />
      <AppButton variant="secondary" class="room-search__toggle-btn" @click="showForm = !showForm">
        <XMarkIcon v-if="showForm" class="room-search__toggle-icon" aria-hidden="true" />
        <PlusIcon v-else class="room-search__toggle-icon" aria-hidden="true" />
        {{ showForm ? '닫기' : '등록' }}
      </AppButton>
    </div>

    <!-- 방 등록 폼 -->
    <form v-if="showForm" class="room-search__form" @submit.prevent="submitNewRoom">
      <div class="room-search__field">
        <label class="room-search__label">지점 (지역)</label>
        <template v-if="!isNewVendor">
          <BaseSelect v-model="selectedVendorId" :options="vendorOptions" variant="input" />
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
              placeholder="지점명 (예: 키이스케이프)"
            />
            <input
              v-model="newVendorRegion"
              class="room-search__input room-search__input--short"
              type="text"
              placeholder="지역 (예: 홍대)"
            />
          </div>
          <button type="button" class="room-search__link-btn" @click="isNewVendor = false; newVendorName = ''; newVendorRegion = ''">
            기존 지점에서 선택
          </button>
        </template>
      </div>
      <div class="room-search__field">
        <label class="room-search__label">테마명</label>
        <input
          v-model="newThemeName"
          class="room-search__input"
          type="text"
          placeholder="예) 셜록홈즈: 마지막 사건"
        />
      </div>
      <div class="room-search__field">
        <label class="room-search__label">포스터 (선택)</label>
        <PosterPicker v-model="posterFile" :disabled="registering" />
      </div>
      <p v-if="registerError" class="room-search__error" role="alert">{{ registerError }}</p>
      <button type="submit" class="room-search__submit-btn" :disabled="registering">
        {{ registering ? '등록 중…' : '테마 등록' }}
      </button>
    </form>

    <!-- 검색 결과 -->
    <AppSpinner v-if="loading" />
    <p v-else-if="searchError" class="room-search__empty room-search__empty--error">
      {{ ERRORS.loadRooms }}
    </p>
    <div v-else-if="groupedRooms.length" class="room-search__groups">
      <section v-for="group in groupedRooms" :key="group.vendorId" class="room-search__group">
        <!-- 지점 헤더 -->
        <div class="room-search__group-header">
          <button class="room-search__group-toggle" @click="toggleVendor(group.vendorId)">
            <span class="room-search__group-name">{{ group.vendorName }}</span>
            <span class="room-search__group-region">{{ group.region }}</span>
            <span class="room-search__group-count">{{ group.rooms.length }}</span>
            <ChevronDownIcon
              class="room-search__group-chevron"
              :class="{ 'room-search__group-chevron--collapsed': collapsedVendors.has(group.vendorId) }"
            />
          </button>
          <button
            class="room-search__action-btn room-search__action-btn--danger"
            @click="handleDeleteVendor(group)"
          >
            <TrashIcon class="room-search__action-btn-icon" />
          </button>
        </div>

        <!-- 테마 목록 -->
        <ul v-if="!collapsedVendors.has(group.vendorId)" class="room-search__themes">
          <li v-for="room in group.rooms" :key="room.id" class="room-search__theme-item">
            <div class="room-search__theme-row">
              <img
                v-if="room.posterPath"
                :src="getRoomPosterUrl(room.posterPath)"
                :alt="`${room.themeName} 포스터`"
                class="room-search__poster"
              />
              <span class="room-search__theme-name">{{ room.themeName }}</span>
              <button class="room-search__action-btn" @click="togglePosterEdit(room.id)">
                <CameraIcon class="room-search__action-btn-icon" />
              </button>
              <button class="room-search__action-btn room-search__action-btn--danger" @click="handleDeleteRoom(room)">
                <TrashIcon class="room-search__action-btn-icon" />
              </button>
            </div>
            <div v-if="editingRoomId === room.id" class="room-search__poster-edit">
              <PosterPicker
                v-model="editingPosterFile"
                :existing-path="room.posterPath ? getRoomPosterUrl(room.posterPath) : null"
                :disabled="uploadingPoster"
              />
              <button
                v-if="editingPosterFile"
                class="room-search__submit-btn"
                :disabled="uploadingPoster"
                @click="handlePosterUpload(room)"
              >
                {{ uploadingPoster ? '올리는 중…' : '포스터 저장' }}
              </button>
            </div>
          </li>
        </ul>
      </section>
    </div>
    <p v-else class="room-search__empty">{{ EMPTY.noSearchTitle }}</p>
  </div>
</template>

<style scoped>
.room-search {
  max-width: var(--content-max);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}


.room-search__input {
  width: 100%;
  height: var(--control-height);
  padding: 0 var(--space-4);
  border: 1px solid var(--color-control-border);
  border-radius: var(--control-radius);
  background: var(--color-surface);
  font-size: var(--text-md);
  color: var(--ink-1000);
  box-sizing: border-box;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.room-search__input::placeholder {
  color: var(--ink-400);
}

.room-search__input:focus {
  outline: none;
  border-color: var(--brand-500);
  box-shadow: var(--control-focus-ring);
}

/* 그룹 리스트 */
.room-search__groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.room-search__group {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  overflow: hidden;
}

.room-search__group-header {
  display: flex;
  align-items: center;
  padding-right: var(--space-2);
}

.room-search__group-toggle {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: 1;
  min-width: 0;
  padding: var(--space-3) var(--space-2) var(--space-3) var(--space-4);
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
}

.room-search__group-toggle:hover {
  background: var(--color-bg);
}

.room-search__group-name {
  font-weight: 700;
  font-size: var(--text-md);
  color: var(--color-text);
}

.room-search__group-region {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  background: var(--color-sunken);
  padding: 2px var(--space-2);
  border-radius: var(--radius-xs);
  white-space: nowrap;
}

.room-search__group-count {
  margin-left: auto;
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--color-text-muted);
}

.room-search__group-chevron {
  width: 16px;
  height: 16px;
  color: var(--color-text-muted);
  flex-shrink: 0;
  transition: transform 0.2s;
}

.room-search__group-chevron--collapsed {
  transform: rotate(-90deg);
}

/* 테마 목록 */
.room-search__themes {
  list-style: none;
  margin: 0;
  padding: 0;
}

.room-search__theme-item {
  border-top: 1px solid var(--color-border-light);
}

.room-search__theme-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4) var(--space-3) var(--space-6);
}

.room-search__poster {
  width: 36px;
  height: 54px;
  object-fit: cover;
  border-radius: var(--radius-xs);
  flex-shrink: 0;
}

.room-search__theme-name {
  flex: 1;
  min-width: 0;
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.room-search__empty {
  font-size: var(--text-md);
  color: var(--color-text-muted);
  text-align: center;
  padding: var(--space-6) 0;
}

.room-search__empty--error {
  color: var(--color-error);
}

.room-search__toolbar {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}

.room-search__toolbar .room-search__input {
  flex: 1;
}


.room-search__toggle-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}


.room-search__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.room-search__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.room-search__label {
  font-size: var(--text-md);
  font-weight: 600;
  color: var(--color-text-sub);
}

.room-search__error {
  font-size: var(--text-md);
  color: var(--color-error);
}

.room-search__submit-btn {
  height: var(--control-height);
  padding: 0 var(--space-4);
  background: var(--brand-500);
  color: var(--paper);
  border: none;
  border-radius: var(--control-radius);
  font-size: var(--text-md);
  font-weight: 600;
  cursor: pointer;
}

.room-search__submit-btn:hover:not(:disabled) {
  background: var(--brand-600);
}

.room-search__submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.room-search__row {
  display: flex;
  gap: var(--space-2);
}

.room-search__input--short {
  max-width: 120px;
}

.room-search__link-btn {
  align-self: flex-start;
  font-size: var(--text-sm);
  color: var(--brand-500);
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}

.room-search__link-btn:hover {
  color: var(--brand-600);
}

.room-search__action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: none;
  color: var(--color-text-muted);
  cursor: pointer;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
}

.room-search__action-btn:hover {
  color: var(--brand-500);
  background: var(--brand-50);
}

.room-search__action-btn--danger:hover {
  color: var(--color-error);
  background: var(--color-error-bg);
}

.room-search__action-btn-icon {
  width: 18px;
  height: 18px;
}

.room-search__poster-edit {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-border);
  background: var(--color-bg);
}
</style>
