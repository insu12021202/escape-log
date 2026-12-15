<script setup lang="ts">
import { reactive, ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import type { Review, SubMetrics, Visibility } from '@/entities/review/types'
import { fetchGenreTags, createReview, updateReview, attachReviewPhoto, detachReviewPhoto } from '@/entities/review/api'
import { uploadPhoto, getRoomPosterUrl } from '@/shared/api/storage'
import { searchRooms, createRoom, fetchRoomsByVendor, updateRoomPosterPath } from '@/entities/room/api'
import type { Room } from '@/entities/room/types'
import { fetchVendors, findOrCreateVendor } from '@/entities/vendor/api'
import type { Vendor } from '@/entities/vendor/types'
import TrailRatingInput from '@/entities/review/ui/TrailRatingInput.vue'
import RoomPoster from '@/entities/room/ui/RoomPoster.vue'
import BaseSelect from '@/shared/ui/BaseSelect.vue'
import PosterPicker from '@/shared/ui/PosterPicker.vue'
import AppChip from '@/shared/ui/AppChip.vue'
import AppStepper from '@/shared/ui/AppStepper.vue'
import BigToggle from '@/shared/ui/BigToggle.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import IconButton from '@/shared/ui/IconButton.vue'
import { CheckIcon, ExclamationCircleIcon, TicketIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import SubMetricsSection from './SubMetricsSection.vue'
import GenreTagSelector from './GenreTagSelector.vue'
import PhotoUploader from './PhotoUploader.vue'
import { uploadRoomPoster } from '@/shared/api/storage'
import { useToastStore } from '@/shared/model/toast'
import { REVIEW_DRAFT_KEY } from '@/shared/lib/storage-keys'
import { TOAST } from '@/shared/lib/messages'
import { getTrailStepLabel, getTrailStepColor, getTrailStepRailColor } from '@/entities/review/lib/trail-grade'

const props = withDefaults(
  defineProps<{
    mode?: 'create' | 'edit'
    reviewId?: string
    initialData?: Partial<{
      roomId: string
      visitedAt: string
      rating: number
      summary: string
      subMetrics: SubMetrics
      isSuccess: boolean
      remainingMinutes: number | null
      headcount: number
      genreTags: string[]
      customGenre: string | null
      wouldRevisit: boolean
      body: string
      hasSpoiler: boolean
      visibility: Visibility
      photos: string[]
    }>
  }>(),
  { mode: 'create' },
)

const router = useRouter()
const toast = useToastStore()

// ── 임시 저장 (create 모드 전용) ──────────────────────
const showRestoreDialog = ref(false)

/** 지점 고르기 상태 — form 밖에 있어서 따로 저장해야 복원 때 지점·새 지점 입력값이 살아난다 (F2) */
interface DraftVendor {
  selectedVendorId: string
  isNewVendor: boolean
  newVendorName: string
  newVendorRegion: string
  showRoomForm: boolean
  themeName: string
}

function saveDraft() {
  if (props.mode !== 'create') return
  const vendor: DraftVendor = {
    selectedVendorId: selectedVendorId.value,
    isNewVendor: isNewVendor.value,
    newVendorName: newVendorName.value,
    newVendorRegion: newVendorRegion.value,
    showRoomForm: showRoomForm.value,
    themeName: roomForm.themeName,
  }
  localStorage.setItem(REVIEW_DRAFT_KEY, JSON.stringify({ form, currentStep: currentStep.value, vendor }))
}

function clearDraft() {
  localStorage.removeItem(REVIEW_DRAFT_KEY)
}

async function loadDraft() {
  let saved: { form: typeof form; currentStep: number; vendor?: Partial<DraftVendor> }
  try {
    const raw = localStorage.getItem(REVIEW_DRAFT_KEY)
    if (!raw) return
    saved = JSON.parse(raw)
  } catch {
    clearDraft()
    return
  }
  Object.assign(form, saved.form)
  currentStep.value = saved.currentStep ?? 1
  const v = saved.vendor ?? {}
  isNewVendor.value = !!v.isNewVendor
  newVendorName.value = v.newVendorName ?? ''
  newVendorRegion.value = v.newVendorRegion ?? ''
  showRoomForm.value = !!v.showRoomForm
  roomForm.themeName = v.themeName ?? ''

  // 기록 중인 테마(이름·포스터)와, 지점이 저장되지 않은 옛 임시 저장의 지점을 테마 id로 되찾는다
  let vendorId = v.selectedVendorId ?? ''
  if (form.roomId) {
    try {
      rooms.value = await searchRooms('')
      if (!isNewVendor.value) vendorId ||= rooms.value.find((r) => r.id === form.roomId)?.vendorId ?? ''
    } catch {
      // 테마 정보를 못 불러와도 나머지 복원은 그대로 둔다
    }
  }
  if (vendorId && vendorId !== selectedVendorId.value) {
    keepRoomOnVendorChange = !!form.roomId
    selectedVendorId.value = vendorId
  }
}
// ────────────────────────────────────────────────────

const vendors = ref<Vendor[]>([])
const selectedVendorId = ref('')
const isNewVendor = ref(false)
const newVendorName = ref('')
const newVendorRegion = ref('')
const vendorRooms = ref<Room[]>([])
const rooms = ref<Room[]>([]) // edit 모드에서 현재 방 표시용
const genreTagOptions = ref<Array<{ id: string; name: string }>>([])
const submitting = ref(false)

// 한줄평 textarea: 내용 높이에 맞춰 자동 확장 (긴 한줄평이 잘리지 않게)
const summaryRef = ref<HTMLTextAreaElement | null>(null)
const formRef = ref<HTMLFormElement | null>(null)
function autoGrowSummary() {
  const el = summaryRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

// 인라인 테마 추가
const showRoomForm = ref(false)
const roomForm = reactive({ themeName: '' })
const roomFormError = ref('')
const roomFormSubmitting = ref(false)
const roomPosterFile = ref<File | null>(null)

// 위자드 스텝 (create 모드 전용)
const TOTAL_STEPS = 4
const currentStep = ref(1)

// 사진 업로드 상태. Spec: §3.4
const selectedPhotos = ref<File[]>([])
const existingPhotos = ref<string[]>(props.initialData?.photos ?? [])
type PhotoState = 'idle' | 'uploading' | 'done' | 'error'
const photoUploadState = ref<PhotoState[]>([])
const pendingReviewId = ref<string | null>(null)

const errors = reactive({
  vendor: '',
  room: '',
  visitedAt: '',
  rating: '',
  summary: '',
  isSuccess: '',
  headcount: '',
  general: '',
})

const form = reactive({
  roomId: props.initialData?.roomId ?? '',
  visitedAt: props.initialData?.visitedAt ?? new Date().toISOString().slice(0, 10),
  rating: props.initialData?.rating ?? 0,
  summary: props.initialData?.summary ?? '',
  subMetrics: (props.initialData?.subMetrics ?? {
    puzzleQuality: 3,
    storyDirection: 3,
    setQuality: 3,
    horror: 3,
    puzzleDifficulty: 3,
    clearDifficulty: 3,
  }) as SubMetrics,
  isSuccess: (props.initialData?.isSuccess ?? null) as boolean | null,
  remainingMinutes: (props.initialData?.remainingMinutes ?? null) as number | null,
  headcount: props.initialData?.headcount ?? 1,
  genreTags: props.initialData?.genreTags ?? ([] as string[]),
  customGenre: (props.initialData?.customGenre ?? null) as string | null,
  wouldRevisit: props.initialData?.wouldRevisit ?? true,
  body: props.initialData?.body ?? '',
  hasSpoiler: props.initialData?.hasSpoiler ?? false,
  visibility: (props.initialData?.visibility ?? 'group') as Visibility,
})

const vendorOptions = computed(() => [
  { value: '', label: '지점을 선택해 주세요' },
  ...vendors.value.map((v) => ({ value: v.id, label: `${v.name} (${v.region})` })),
])

/** 테마를 직접 입력 중이고 아직 등록하지 않음(새 지점·기존 지점 모두) — 이때 주 행동은 카드 안 등록 버튼이다 */
const awaitingNewRoom = computed(
  () => props.mode === 'create' && currentStep.value === 1 && showRoomForm.value && !form.roomId,
)

const roomOptions = computed(() => [
  // 직접 입력 카드가 열려 셀렉트가 꺼지면, 할 수 없는 행동 대신 지금 상태를 말한다
  { value: '', label: showRoomForm.value ? '테마 직접 입력 중' : '테마를 선택해 주세요' },
  ...vendorRooms.value.map((r) => ({ value: r.id, label: r.themeName })),
])

const wizardTitle = computed(() => {
  switch (currentStep.value) {
    case 1: return '어느 테마를 다녀오셨어요?'
    case 2: return '테마는 어땠어요?'
    case 3: return '탈출은 성공하셨어요?'
    case 4: return '조금 더 적어볼까요?'
    default: return ''
  }
})

const sectionShortTitles: Record<number, string> = {
  1: '다녀온 테마',
  2: '테마 평가',
  3: '방문 정보',
  4: '추가 기록',
}

// 고른 테마·지금까지 답한 값 — 단계를 넘겨도 무엇을 기록 중인지 보이게 (direction §4)
const selectedRoom = computed(
  () =>
    vendorRooms.value.find((r) => r.id === form.roomId) ??
    rooms.value.find((r) => r.id === form.roomId) ??
    null,
)
/** 직접 입력 중인 테마 — 데스크톱 왼쪽 카드 자리에 입력값을 미리 보여 준다 */
const typedRoom = computed(() => {
  const themeName = roomForm.themeName.trim()
  if (!awaitingNewRoom.value || !themeName) return null
  const vendorName = isNewVendor.value
    ? newVendorName.value.trim()
    : (vendors.value.find((v) => v.id === selectedVendorId.value)?.name ?? '')
  return { themeName, vendorName }
})
const selectedPosterUrl = computed(() =>
  selectedRoom.value?.posterPath ? getRoomPosterUrl(selectedRoom.value.posterPath) : null,
)

function stepValue(step: number): string {
  if (step === 1) return selectedRoom.value?.themeName ?? ''
  if (step === 2) return form.rating ? getTrailStepLabel(form.rating) : ''
  if (step === 3) return form.isSuccess === null ? '' : form.isSuccess ? '성공' : '실패'
  return ''
}

// 수정 모드 섹션 바로가기: 지금 보고 있는 섹션 표시(스크롤 위치 기준)
const activeSection = ref(1)
let sectionObserver: IntersectionObserver | null = null
function observeSections() {
  if (props.mode !== 'edit' || typeof IntersectionObserver === 'undefined') return
  sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) activeSection.value = Number(entry.target.id.replace('edit-section-', ''))
      }
    },
    // 화면 위쪽 띠(20%~35%)에 들어온 섹션을 "지금"으로 본다
    { rootMargin: '-20% 0px -65% 0px' },
  )
  for (let i = 1; i <= TOTAL_STEPS; i++) {
    const el = document.getElementById(`edit-section-${i}`)
    if (el) sectionObserver.observe(el)
  }
}
onBeforeUnmount(() => sectionObserver?.disconnect())

// 진행 길 색 — 등급을 고르면 지나온 길을 그 기록의 등급 색으로(목록 타임라인에 놓일 모습).
// 고르기 전에는 브랜드색. 반반 등급은 지나온 길 전체를 한 번만 나눈다(구간마다 줄무늬가 반복되지 않게)
const progressStyle = computed(() => {
  if (!form.rating) return {}
  return {
    '--progress-node': getTrailStepColor(form.rating),
    '--progress-rail-v': getTrailStepRailColor(form.rating, 'vertical'),
    '--progress-rail-h': getTrailStepRailColor(form.rating, 'horizontal'),
  }
})

/** 지나온 구간 i(1부터)가 길 전체 그라데이션의 어느 조각을 보일지 — 구간 수 k, 위치 비율 p */
function segmentStyle(i: number) {
  const k = currentStep.value - 1
  if (!form.rating || i >= currentStep.value || k < 1) return undefined
  return { '--seg-k': k, '--seg-p': k > 1 ? `${((i - 1) / (k - 1)) * 100}%` : '0%' }
}

// 임시 저장 복원 시트 — 어떤 기록을 쓰던 중이었는지(테마·단계) 보여 준다
const draftInfo = ref<{ step: number; room: Room | null } | null>(null)
async function readDraftInfo() {
  try {
    const raw = localStorage.getItem(REVIEW_DRAFT_KEY)
    if (!raw) return
    const saved = JSON.parse(raw) as { form?: { roomId?: string }; currentStep?: number }
    draftInfo.value = { step: saved.currentStep ?? 1, room: null }
    const roomId = saved.form?.roomId
    if (!roomId) return
    const list = await searchRooms('')
    rooms.value = list
    draftInfo.value = { step: saved.currentStep ?? 1, room: list.find((r) => r.id === roomId) ?? null }
  } catch {
    draftInfo.value = null
  }
}
const draftPosterUrl = computed(() =>
  draftInfo.value?.room?.posterPath ? getRoomPosterUrl(draftInfo.value.room.posterPath) : null,
)

const successToggleValue = computed(() =>
  form.isSuccess === null ? '' : form.isSuccess ? 'success' : 'fail',
)

function onSuccessToggle(v: string) {
  form.isSuccess = v === 'success' ? true : v === 'fail' ? false : null
}

onMounted(async () => {
  const [vendorList, tagList] = await Promise.all([fetchVendors(), fetchGenreTags()])
  vendors.value = vendorList
  genreTagOptions.value = tagList

  // edit 모드: 현재 방 정보 로드하여 표시
  if (props.mode === 'edit' && props.initialData?.roomId) {
    const roomList = await searchRooms('')
    rooms.value = roomList
    const currentRoom = roomList.find((r) => r.id === props.initialData!.roomId)
    if (currentRoom) {
      selectedVendorId.value = currentRoom.vendorId
    }
  }

  await nextTick()
  observeSections()

  if (props.mode === 'create' && localStorage.getItem(REVIEW_DRAFT_KEY)) {
    showRestoreDialog.value = true
    readDraftInfo()
  }
})

// 지점 선택 시 해당 지점의 테마 목록 로드. 임시 저장 복원으로 지점을 채울 때는 고른 테마를 지우지 않는다
let keepRoomOnVendorChange = false
watch(selectedVendorId, async (vendorId) => {
  if (vendorId) errors.vendor = ''
  if (props.mode === 'edit') return
  if (keepRoomOnVendorChange) keepRoomOnVendorChange = false
  else form.roomId = ''
  if (!vendorId) {
    vendorRooms.value = []
    return
  }
  vendorRooms.value = await fetchRoomsByVendor(vendorId)
})

watch(
  [() => ({ ...form }), currentStep, selectedVendorId, isNewVendor, newVendorName, newVendorRegion, showRoomForm, () => roomForm.themeName],
  saveDraft,
  { deep: true },
)

// 한줄평 값/스텝 변화 시 textarea 높이 재계산 (타이핑·임시저장 복원·edit 초기값 모두 커버)
watch([() => form.summary, currentStep], () => nextTick(autoGrowSummary))
onMounted(() => nextTick(autoGrowSummary))

async function handleCreateRoom() {
  roomFormError.value = ''

  // 새 지점 모드: 지점 생성 후 테마 추가
  if (isNewVendor.value) {
    if (!newVendorName.value.trim()) { roomFormError.value = '지점명을 입력해 주세요'; return }
    if (!newVendorRegion.value.trim()) { roomFormError.value = '지역을 입력해 주세요'; return }
  } else {
    if (!selectedVendorId.value) { roomFormError.value = '지점을 선택해 주세요'; return }
  }
  if (!roomForm.themeName.trim()) { roomFormError.value = '테마명을 입력해 주세요'; return }

  roomFormSubmitting.value = true
  try {
    let vendorId = selectedVendorId.value

    if (isNewVendor.value) {
      const vendor = await findOrCreateVendor(newVendorName.value.trim(), newVendorRegion.value.trim())
      vendorId = vendor.id
      if (!vendors.value.find((v) => v.id === vendor.id)) {
        vendors.value.push(vendor)
      }
      selectedVendorId.value = vendor.id
      isNewVendor.value = false
      newVendorName.value = ''
      newVendorRegion.value = ''
    }

    const newRoom = await createRoom({
      vendorId,
      themeName: roomForm.themeName.trim(),
    })

    if (roomPosterFile.value) {
      try {
        const posterPath = await uploadRoomPoster(newRoom.id, roomPosterFile.value)
        await updateRoomPosterPath(newRoom.id, posterPath)
        newRoom.posterPath = posterPath
      } catch (err) {
        console.error('포스터 업로드 실패:', err)
        toast.error(TOAST.posterUploadFailed)
      }
    }

    vendorRooms.value.push(newRoom)
    form.roomId = newRoom.id
    showRoomForm.value = false
    roomForm.themeName = ''
    roomPosterFile.value = null
  } catch (e) {
    console.error(e)
    roomFormError.value = '등록하지 못했어요. 다시 시도해 주세요'
  } finally {
    roomFormSubmitting.value = false
  }
}

function validateStep(step: number): boolean {
  switch (step) {
    case 1:
      errors.vendor = ''
      errors.room = ''
      errors.visitedAt = ''
      if (props.mode === 'create' && !form.roomId) {
        // 지점을 안 골랐으면 꺼진 테마 칸이 아니라 지점 칸에서 알린다
        if (!isNewVendor.value && !selectedVendorId.value && vendors.value.length) {
          errors.vendor = '지점을 선택해 주세요'
        } else {
          errors.room = '테마를 선택해 주세요'
        }
        return false
      }
      if (!form.visitedAt) {
        errors.visitedAt = '방문일을 선택해 주세요'
        return false
      }
      return true
    case 2:
      errors.rating = ''
      errors.summary = ''
      if (form.rating < 1) {
        errors.rating = '오늘 걸은 길을 골라 주세요'
        return false
      }
      if (!form.summary.trim()) {
        errors.summary = '한줄평을 입력해 주세요'
        return false
      }
      if (form.summary.length > 100) {
        errors.summary = '한줄평은 100자 이내로 써 주세요'
        return false
      }
      return true
    case 3:
      errors.isSuccess = ''
      errors.headcount = ''
      if (form.isSuccess === null) {
        errors.isSuccess = '성공했는지 선택해 주세요'
        return false
      }
      if (!form.headcount || form.headcount < 1) {
        errors.headcount = '인원을 1명 이상 선택해 주세요'
        return false
      }
      return true
    case 4:
      errors.general = ''
      if (form.body.length > 3000) {
        errors.general = '본문은 3000자 이내로 써 주세요'
        return false
      }
      return true
  }
  return true
}

/**
 * 막힌 이유를 보이게 한다 — 모바일에서 오류가 하단 바 뒤에 가려지던 문제.
 * 첫 오류를 화면 가운데로 올리고 그 칸(직접 입력 카드면 카드의 등록 버튼)에 포커스한다.
 */
async function revealFirstError() {
  await nextTick()
  const error = formRef.value?.querySelector<HTMLElement>('.review-form__field-error')
  if (!error) return
  const card = error.closest('.review-form__room-mini')
  const target = card
    ? card.querySelector<HTMLElement>('button.app-btn')
    : error.closest('.review-form__field')?.querySelector<HTMLElement>('input, textarea, select, button')
  target?.focus({ preventScroll: true })
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  error.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
}

function goNext() {
  if (!validateStep(currentStep.value)) {
    void revealFirstError()
    return
  }
  currentStep.value++
}

function goPrev() {
  currentStep.value--
}

// 실패한 단계로 돌아가 오류를 보여 준다 — 옛 임시 저장은 방문일이 빈 채로 뒤 단계에서 이어질 수 있다
function validateForm(): boolean {
  for (let step = 1; step <= TOTAL_STEPS; step++) {
    if (!validateStep(step)) {
      if (props.mode === 'create') currentStep.value = step
      return false
    }
  }
  return true
}

async function handleSubmit() {
  if (!validateForm()) {
    void revealFirstError()
    return
  }
  // 이미 리뷰가 생성된 상태라면 사진 재시도만 수행
  if (pendingReviewId.value) {
    await retryPhotoUpload()
    return
  }

  submitting.value = true

  try {
    // 선택한 태그 이름 → ID 매핑
    const genreTagIds = form.genreTags
      .map((name) => genreTagOptions.value.find((t) => t.name === name)?.id)
      .filter((id): id is string => !!id)

    const payload = {
      visitedAt: form.visitedAt,
      rating: form.rating,
      summary: form.summary,
      subMetrics: form.subMetrics as Review['subMetrics'],
      visitMeta: {
        isSuccess: form.isSuccess as boolean,
        remainingMinutes: form.remainingMinutes,
        headcount: form.headcount,
        wouldRevisit: form.wouldRevisit,
      },
      genreTagIds,
      customGenre: form.customGenre,
      body: form.body,
      hasSpoiler: form.hasSpoiler,
      visibility: form.visibility,
    }

    let reviewId: string
    if (props.mode === 'edit' && props.reviewId) {
      await updateReview(props.reviewId, payload)
      reviewId = props.reviewId
    } else {
      const defaultGroupId = import.meta.env.VITE_DEFAULT_GROUP_ID as string
      const created = await createReview({ roomId: form.roomId, groupId: defaultGroupId, ...payload })
      reviewId = created.id
    }

    if (selectedPhotos.value.length > 0) {
      pendingReviewId.value = reviewId
      const allDone = await uploadPhotos(reviewId)
      if (!allDone) {
        // 업로드 실패 — 리뷰는 저장됨, 사진 재시도 안내
        errors.general = '리뷰는 저장됐지만 일부 사진을 올리지 못했어요. 다시 시도하거나 그대로 넘어갈 수 있어요'
        return
      }
    }

    navigateAfterSave(reviewId)
  } catch (e) {
    console.error(e)
    errors.general = '리뷰를 저장하지 못했어요. 잠시 후 다시 시도해 주세요'
  } finally {
    submitting.value = false
  }
}

/** 사진 업로드 시도. 모두 성공하면 true 반환. */
async function uploadPhotos(reviewId: string): Promise<boolean> {
  photoUploadState.value = selectedPhotos.value.map(() => 'uploading' as PhotoState)

  let anyError = false
  for (let i = 0; i < selectedPhotos.value.length; i++) {
    if (photoUploadState.value[i] === 'done') continue
    try {
      const path = await uploadPhoto(reviewId, selectedPhotos.value[i]!, i)
      await attachReviewPhoto(reviewId, path, i)
      photoUploadState.value[i] = 'done'
    } catch (e) {
      console.error(e)
      photoUploadState.value[i] = 'error'
      anyError = true
    }
  }
  return !anyError
}

/** 실패한 사진만 재시도 */
async function retryPhotoUpload() {
  if (!pendingReviewId.value) return
  submitting.value = true
  errors.general = ''
  try {
    const allDone = await uploadPhotos(pendingReviewId.value)
    if (allDone) {
      navigateAfterSave(pendingReviewId.value)
    } else {
      errors.general = '일부 사진을 올리지 못했어요. 다시 시도해 주세요'
    }
  } finally {
    submitting.value = false
  }
}

/** 사진 없이 이동 (리뷰는 이미 저장된 상태) */
function skipPhotosAndNavigate() {
  if (pendingReviewId.value) navigateAfterSave(pendingReviewId.value)
}

/** 기존 사진 삭제 (Storage + DB 즉시 반영) */
async function handleRemoveExistingPhoto(path: string) {
  if (!props.reviewId) return
  try {
    await detachReviewPhoto(props.reviewId, path)
    existingPhotos.value = existingPhotos.value.filter((p) => p !== path)
    toast.success(TOAST.photoDeleted)
  } catch (e) {
    console.error(e)
    toast.error(TOAST.photoDeleteFailed)
  }
}

function navigateAfterSave(reviewId: string) {
  clearDraft()
  if (props.mode === 'edit') {
    toast.success(TOAST.reviewUpdated)
    router.push(`/review/${reviewId}`)
  } else {
    toast.success(TOAST.reviewSaved)
    router.push('/')
  }
}
</script>

<template>
  <!-- 임시 저장 복원 다이얼로그 -->
  <Teleport to="body">
    <div v-if="showRestoreDialog" class="draft-overlay">
      <div class="draft-dialog" role="dialog" aria-modal="true" aria-labelledby="draft-dialog-title">
        <p id="draft-dialog-title" class="draft-dialog__title">이전에 작성하던 리뷰가 있어요</p>
        <div v-if="draftInfo?.room" class="wizard-theme draft-dialog__theme">
          <RoomPoster
            :src="draftPosterUrl"
            :alt="`${draftInfo.room.themeName} 포스터`"
            size="sm"
            :placeholder="draftInfo.room.themeName.slice(0, 1)"
          />
          <div class="wizard-theme__text">
            <p class="wizard-theme__name">{{ draftInfo.room.themeName }}</p>
            <p class="wizard-theme__vendor">{{ draftInfo.room.vendorName }} · {{ draftInfo.step }}단계까지 썼어요</p>
          </div>
        </div>
        <p class="draft-dialog__desc">이어서 작성하시겠어요?</p>
        <div class="draft-dialog__actions">
          <AppButton variant="secondary" block @click="clearDraft(); showRestoreDialog = false">
            새로 쓰기
          </AppButton>
          <AppButton block @click="loadDraft(); showRestoreDialog = false">이어서 쓰기</AppButton>
        </div>
      </div>
    </div>
  </Teleport>

  <form ref="formRef" class="review-form" :class="{ 'review-form--edit': mode === 'edit' }" @submit.prevent="handleSubmit">

    <!-- 위자드: 닫기 + 진행 수 / 진행 길(데스크톱은 단계 목록) / 질문 -->
    <div v-if="mode === 'create'" class="wizard-bar">
      <IconButton label="닫고 내 기록으로" to="/">
        <XMarkIcon />
      </IconButton>
      <!-- 모바일: 기록 중인 테마 한 줄(질문 위치를 밀지 않게 머리 줄 안에) -->
      <p v-if="currentStep > 1 && selectedRoom" class="wizard-bar__theme">
        <span class="wizard-bar__poster">
          <RoomPoster :src="selectedPosterUrl" :alt="`${selectedRoom.themeName} 포스터`" size="sm" />
        </span>
        <!-- 테마명을 앞에 — 말줄임이 지점명부터 자르게 -->
        <span class="wizard-bar__theme-text"><strong>{{ selectedRoom.themeName }}</strong> · {{ selectedRoom.vendorName }}</span>
      </p>
      <span class="wizard-bar__count tnum" aria-hidden="true">{{ currentStep }} / {{ TOTAL_STEPS }}</span>
    </div>
    <!-- 데스크톱 왼쪽 칼럼: 기록 중인 테마 카드 + 단계 목록(수정은 섹션 바로가기) -->
    <div class="wizard-side">
    <div v-if="selectedRoom" class="wizard-theme wizard-theme--side">
      <RoomPoster
        :src="selectedPosterUrl"
        :alt="`${selectedRoom.themeName} 포스터`"
        size="thumb"
        :placeholder="selectedRoom.themeName.slice(0, 1)"
      />
      <div class="wizard-theme__text">
        <p class="wizard-theme__vendor">{{ selectedRoom.vendorName }}</p>
        <p class="wizard-theme__name">{{ selectedRoom.themeName }}</p>
        <p v-if="mode === 'edit'" class="wizard-theme__hint">테마는 바꿀 수 없어요</p>
      </div>
    </div>
    <!-- 테마를 고르기 전에도 같은 자리를 지켜 단계 목록이 내려가지 않게 -->
    <div v-else-if="mode === 'create'" class="wizard-theme wizard-theme--side wizard-theme--slot">
      <span class="wizard-theme__slot" aria-hidden="true"><TicketIcon /></span>
      <!-- 직접 입력 중이면 입력값을 미리 보여 준다(등록 전이라 포스터 자리는 그대로) -->
      <div v-if="typedRoom" class="wizard-theme__text">
        <p v-if="typedRoom.vendorName" class="wizard-theme__vendor">{{ typedRoom.vendorName }}</p>
        <p class="wizard-theme__name">{{ typedRoom.themeName }}</p>
      </div>
      <div v-else class="wizard-theme__text">
        <p class="wizard-theme__vendor">다녀온 테마</p>
        <p class="wizard-theme__hint">고르면 여기에 포스터와 함께 보여요</p>
      </div>
    </div>
    <ol
      v-if="mode === 'create'"
      class="wizard-steps"
      :class="{ 'wizard-steps--graded': !!form.rating }"
      :style="progressStyle"
      aria-label="진행 단계"
    >
      <li
        v-for="i in TOTAL_STEPS"
        :key="i"
        class="wizard-steps__item"
        :class="{ 'is-done': i < currentStep, 'is-current': i === currentStep }"
        :aria-current="i === currentStep ? 'step' : undefined"
      >
        <span class="wizard-steps__bar" :style="segmentStyle(i)" aria-hidden="true" />
        <span class="wizard-steps__marker tnum" aria-hidden="true">
          <CheckIcon v-if="i < currentStep" />
          <template v-else>{{ i }}</template>
        </span>
        <span class="wizard-steps__label">{{ sectionShortTitles[i] }}</span>
        <span class="wizard-steps__value">
          <!-- 1단계 값(테마)은 위 테마 카드가 보여 준다 -->
          <!-- 등급은 표지·레일 색이 이미 말하므로 글자만 -->
          <template v-if="i > 1 && i < currentStep && stepValue(i)">{{ stepValue(i) }}</template>
        </span>
      </li>
    </ol>
    <!-- 수정 모드 데스크톱: 섹션 바로가기 -->
    <nav v-if="mode === 'edit'" class="edit-sections" aria-label="수정할 섹션">
      <a
        v-for="i in TOTAL_STEPS"
        :key="i"
        :href="`#edit-section-${i}`"
        class="edit-sections__link"
        :class="{ 'is-active': activeSection === i }"
        :aria-current="activeSection === i ? 'location' : undefined"
        @click="activeSection = i"
      >
        {{ sectionShortTitles[i] }}
      </a>
    </nav>
    </div>

    <div class="review-form__main">
    <div v-if="mode === 'create'" class="wizard-head">
      <h1 class="wizard-title">{{ wizardTitle }}</h1>
    </div>

    <!-- 섹션 1: 어디서 -->
    <section v-if="mode === 'edit' || currentStep === 1" :id="mode === 'edit' ? 'edit-section-1' : undefined" class="review-form__section">
      <h2 v-if="mode === 'edit'" class="section-head">{{ sectionShortTitles[1] }}</h2>

      <div class="review-form__field" :class="{ 'review-form__field--fixed-theme': mode === 'edit' }">
        <!-- 수정 모드 데스크톱은 왼쪽 칼럼 카드가 대신하므로 이 칸 전체를 숨긴다 -->
        <label class="review-form__label">{{ mode === 'edit' ? '지점 · 테마' : isNewVendor ? '지점 정보' : '지점 선택 *' }}</label>
        <template v-if="mode === 'edit'">
          <!-- 데스크톱은 왼쪽 칼럼 카드가 보여 주므로 모바일에서만 -->
          <div v-if="selectedRoom" class="wizard-theme">
            <RoomPoster
              :src="selectedPosterUrl"
              :alt="`${selectedRoom.themeName} 포스터`"
              size="sm"
              :placeholder="selectedRoom.themeName.slice(0, 1)"
            />
            <div class="wizard-theme__text">
              <p class="wizard-theme__vendor">{{ selectedRoom.vendorName }}</p>
              <p class="wizard-theme__name">{{ selectedRoom.themeName }}</p>
            </div>
          </div>
          <p class="review-form__hint">테마는 바꿀 수 없어요</p>
        </template>
        <div v-else-if="!isNewVendor && vendors.length === 0" class="review-form__empty">
          <p class="review-form__empty-text">아직 등록된 지점이 없어요. 다녀온 지점을 직접 입력해 주세요.</p>
          <AppButton variant="secondary" @click="isNewVendor = true; showRoomForm = true">지점 직접 입력하기</AppButton>
        </div>
        <template v-else-if="!isNewVendor">
          <BaseSelect v-model="selectedVendorId" :options="vendorOptions" variant="input" aria-label="지점" />
          <p v-if="errors.vendor" class="review-form__field-error" role="alert">{{ errors.vendor }}</p>
          <button type="button" class="review-form__add-room-toggle" @click="isNewVendor = true; showRoomForm = true">
            지점 직접 입력하기
          </button>
        </template>
        <template v-else>
          <div class="review-form__row">
            <div class="review-form__field review-form__field--inline review-form__field--grow">
              <label class="review-form__sublabel" for="new-vendor-name">지점명 *</label>
              <input id="new-vendor-name" v-model="newVendorName" class="review-form__input" type="text" placeholder="예: 키이스케이프" />
            </div>
            <div class="review-form__field review-form__field--inline">
              <label class="review-form__sublabel" for="new-vendor-region">지역 *</label>
              <input id="new-vendor-region" v-model="newVendorRegion" class="review-form__input" type="text" placeholder="예: 홍대" />
            </div>
          </div>
          <button type="button" class="review-form__add-room-toggle" @click="isNewVendor = false; newVendorName = ''; newVendorRegion = ''; showRoomForm = false">
            등록된 지점에서 선택하기
          </button>
        </template>
      </div>

      <div v-if="mode !== 'edit'" class="review-form__field">
        <label class="review-form__label">{{ isNewVendor ? '테마 정보' : '테마 선택 *' }}</label>
        <!-- 직접 입력 카드가 열려 있으면 셀렉트와 카드가 경쟁하지 않게 끈다 -->
        <BaseSelect v-if="!isNewVendor" v-model="form.roomId" :options="roomOptions" variant="input" aria-label="테마" :disabled="!selectedVendorId || showRoomForm" />
        <!-- 테마를 직접 입력 중이면 "선택" 오류 대신 카드 안 안내가 오류로 바뀐다 -->
        <p v-if="errors.room && !awaitingNewRoom" class="review-form__field-error" role="alert">{{ errors.room }}</p>

          <!-- 인라인 테마 추가 -->
          <button v-if="!showRoomForm && (selectedVendorId || isNewVendor)" type="button" class="review-form__add-room-toggle" @click="showRoomForm = true">
            테마 직접 입력하기
          </button>
          <button v-if="showRoomForm && !isNewVendor" type="button" class="review-form__add-room-toggle" @click="showRoomForm = false">
            직접 입력 닫기
          </button>

          <Transition name="expand">
            <div v-if="showRoomForm" class="review-form__room-mini">
              <div class="review-form__field">
                <label class="review-form__sublabel" for="new-room-theme">테마명 *</label>
                <input id="new-room-theme" v-model="roomForm.themeName" class="review-form__input" type="text" placeholder="예: 탈옥" />
              </div>
              <div class="review-form__field">
                <p class="review-form__sublabel">포스터 (선택)</p>
                <PosterPicker v-model="roomPosterFile" :disabled="roomFormSubmitting" />
              </div>
              <p v-if="roomFormError" class="review-form__field-error" role="alert">{{ roomFormError }}</p>
              <!-- 직접 입력한 테마는 등록해야 골라진다 — 이 단계의 다음 행동을 카드 안 주 버튼으로.
                   등록 전에 다음을 누르면 같은 안내가 오류로 바뀐다 -->
              <!-- key로 요소를 바꿔 끼워야 role="alert"가 새로 읽힌다 -->
              <p
                v-else-if="awaitingNewRoom"
                id="room-mini-note"
                :key="errors.room ? 'error' : 'hint'"
                :class="errors.room ? 'review-form__field-error review-form__field-error--banner' : 'review-form__hint'"
                :role="errors.room ? 'alert' : undefined"
              >
                <ExclamationCircleIcon v-if="errors.room" class="review-form__error-icon" aria-hidden="true" />
                {{ isNewVendor ? '지점과 테마를 등록하고 선택해야 다음 단계로 갈 수 있어요.' : '테마를 등록하고 선택해야 다음 단계로 갈 수 있어요.' }}
              </p>
              <AppButton
                :variant="awaitingNewRoom ? 'primary' : 'secondary'"
                block
                :loading="roomFormSubmitting"
                :aria-describedby="awaitingNewRoom ? 'room-mini-note' : undefined"
                @click="handleCreateRoom"
              >
                {{ isNewVendor ? '지점·테마 등록하고 선택하기' : '테마 등록하고 선택하기' }}
              </AppButton>
            </div>
          </Transition>
      </div>

      <div class="review-form__field">
        <label class="review-form__label" for="visited-at-input">방문일 *</label>
        <input
          id="visited-at-input"
          v-model="form.visitedAt"
          class="review-form__input"
          type="date"
          aria-required="true"
          :aria-invalid="!!errors.visitedAt"
          :aria-describedby="errors.visitedAt ? 'visited-at-error' : undefined"
        />
        <p
          v-if="errors.visitedAt"
          id="visited-at-error"
          class="review-form__field-error"
          role="alert"
        >{{ errors.visitedAt }}</p>
      </div>
    </section>

    <!-- 섹션 2: 어땠나 -->
    <section v-if="mode === 'edit' || currentStep === 2" :id="mode === 'edit' ? 'edit-section-2' : undefined" class="review-form__section">
      <h2 v-if="mode === 'edit'" class="section-head">{{ sectionShortTitles[2] }}</h2>

      <div class="review-form__field">
        <label class="review-form__label">오늘의 길 *</label>
        <div class="review-form__trail"><TrailRatingInput v-model="form.rating" /></div>
        <p v-if="errors.rating" class="review-form__field-error" role="alert">{{ errors.rating }}</p>
      </div>

      <div class="review-form__field">
        <label class="review-form__label" for="summary-input">한줄평 *</label>
        <textarea
          id="summary-input"
          ref="summaryRef"
          v-model="form.summary"
          class="review-form__input review-form__summary"
          maxlength="100"
          rows="1"
          placeholder="100자 이내로 작성"
          @input="autoGrowSummary"
          :aria-invalid="!!errors.summary"
          :aria-describedby="errors.summary ? 'summary-error' : undefined"
        />
        <span class="review-form__counter tnum">{{ form.summary.length }}/100</span>
        <p
          v-if="errors.summary"
          id="summary-error"
          class="review-form__field-error"
          role="alert"
        >{{ errors.summary }}</p>
      </div>

      <!-- 보조 지표 Spec: §3.2 -->
      <SubMetricsSection v-model="form.subMetrics" />
    </section>

    <!-- 섹션 3: 어떻게 -->
    <section v-if="mode === 'edit' || currentStep === 3" :id="mode === 'edit' ? 'edit-section-3' : undefined" class="review-form__section">
      <h2 v-if="mode === 'edit'" class="section-head">{{ sectionShortTitles[3] }}</h2>

      <div class="review-form__field">
        <label class="review-form__label">결과 *</label>
        <BigToggle
          :model-value="successToggleValue"
          :options="[
            { value: 'success', label: '성공', icon: 'check', accent: 'var(--color-success)' },
            { value: 'fail',    label: '실패', icon: 'cross', accent: 'var(--color-error)' },
          ]"
          @update:model-value="onSuccessToggle"
        />
        <p v-if="errors.isSuccess" class="review-form__field-error" role="alert">{{ errors.isSuccess }}</p>
      </div>

      <div class="review-form__row">
        <div class="review-form__field review-form__field--stepper">
          <label class="review-form__label">인원 수 *</label>
          <AppStepper v-model="form.headcount" :min="1" :max="10" unit="명" />
          <p v-if="errors.headcount" class="review-form__field-error" role="alert">{{ errors.headcount }}</p>
        </div>

        <div class="review-form__field review-form__field--inline">
          <label class="review-form__label" for="remaining-input">남은 시간</label>
          <div class="review-form__suffix-wrap">
            <input
              id="remaining-input"
              v-model.number="form.remainingMinutes"
              class="review-form__input review-form__input--suffix"
              type="number"
              inputmode="numeric"
              min="0"
              max="120"
              placeholder="선택"
            />
            <span class="review-form__suffix" aria-hidden="true">분</span>
          </div>
        </div>
      </div>

      <GenreTagSelector
        v-model="form.genreTags"
        :custom-genre="form.customGenre"
        @update:custom-genre="form.customGenre = $event"
      />

      <div class="review-form__field">
        <label class="review-form__label">재방문 의사</label>
        <div class="review-form__chip-row">
          <AppChip :active="form.wouldRevisit === true" @click="form.wouldRevisit = true">다시 갈래요</AppChip>
          <AppChip :active="form.wouldRevisit === false" @click="form.wouldRevisit = false">안 갈래요</AppChip>
        </div>
      </div>
    </section>

    <!-- 섹션 4: 더 남길 것 -->
    <section v-if="mode === 'edit' || currentStep === 4" :id="mode === 'edit' ? 'edit-section-4' : undefined" class="review-form__section">
      <h2 v-if="mode === 'edit'" class="section-head">{{ sectionShortTitles[4] }}</h2>

      <div class="review-form__field">
        <label class="review-form__label" for="body-input">본문</label>
        <textarea
          id="body-input"
          v-model="form.body"
          class="review-form__textarea"
          maxlength="3000"
          rows="5"
          placeholder="자유롭게 작성 (3000자 이내)"
          :aria-invalid="!!errors.general"
          :aria-describedby="errors.general ? 'body-error' : undefined"
        />
        <span class="review-form__counter tnum">{{ form.body.length }}/3000</span>
      </div>

      <div
        class="review-form__spoiler-card"
        :class="{ 'review-form__spoiler-card--active': form.hasSpoiler }"
      >
        <label class="review-form__spoiler-label">
          <input type="checkbox" v-model="form.hasSpoiler" class="review-form__checkbox" />
          <span>스포일러 포함</span>
        </label>
        <p class="review-form__spoiler-hint">체크하면 한줄평과 본문이 다른 사람에게 흐리게 보여요</p>
      </div>

      <div class="review-form__field">
        <label class="review-form__label">사진 (최대 3장)</label>
        <PhotoUploader
          v-model="selectedPhotos"
          :existing-paths="existingPhotos"
          :disabled="!!pendingReviewId"
          @remove-existing="handleRemoveExistingPhoto"
        />
      </div>

      <div class="review-form__field">
        <label class="review-form__label">공개 범위</label>
        <div class="review-form__chip-row">
          <AppChip :active="form.visibility === 'group'" @click="form.visibility = 'group'">회원 공개</AppChip>
          <AppChip :active="form.visibility === 'private'" @click="form.visibility = 'private'">나만 보기</AppChip>
        </div>
      </div>
    </section>

    <p
      v-if="(mode === 'edit' || currentStep === 4) && errors.general"
      id="body-error"
      class="review-form__field-error"
      role="alert"
    >{{ errors.general }}</p>

    <!-- 사진 업로드 실패 시 retry / skip 버튼 -->
    <div v-if="pendingReviewId && photoUploadState.some((s) => s === 'error')" class="review-form__photo-actions">
      <AppButton size="lg" block :loading="submitting" @click="retryPhotoUpload">사진 다시 올리기</AppButton>
      <AppButton variant="secondary" size="lg" block :disabled="submitting" @click="skipPhotosAndNavigate">
        사진 없이 넘어가기
      </AppButton>
    </div>

    <div v-if="!pendingReviewId" class="review-form__footer">
      <AppButton
        v-if="mode === 'create' && currentStep > 1"
        variant="secondary"
        size="lg"
        class="review-form__prev"
        @click="goPrev"
      >
        이전
      </AppButton>
      <AppButton
        v-if="mode === 'create' && currentStep < TOTAL_STEPS"
        size="lg"
        :variant="awaitingNewRoom ? 'secondary' : 'primary'"
        class="review-form__next"
        @click="goNext"
      >
        다음
      </AppButton>
      <AppButton v-else type="submit" size="lg" class="review-form__next" :loading="submitting">
        {{ mode === 'edit' ? '수정 완료' : '리뷰 저장하기' }}
      </AppButton>
    </div>
    </div>
  </form>
</template>

<style scoped>
.review-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  /* 내용이 짧아도 하단 바가 화면 아래에 붙도록 화면 높이를 채운다 */
  min-height: calc(100dvh - var(--shell-offset-top) - var(--space-2));
}

.review-form--edit {
  min-height: 0;
}

/* ── 위자드 ── */
.wizard-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 calc(var(--space-2) * -1);
}

.wizard-bar__count {
  padding-right: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
}

/* 진행 길 — 모바일은 노드 4개를 잇는 레일(목록 타임라인과 같은 문법), 데스크톱은 세로 단계 목록.
   지나온 구간·노드는 브랜드색, 지금 노드는 링, 남은 길은 회색 */
.wizard-steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr) auto;
  align-items: center;
  list-style: none;
}

.wizard-steps__item {
  display: flex;
  align-items: center;
}

.wizard-steps__item::before {
  content: '';
  flex: none;
  order: 0;
  width: var(--node-size-sm);
  height: var(--node-size-sm);
  border-radius: var(--radius-pill);
  background: var(--color-border-strong);
  transition: background var(--transition-base), box-shadow var(--transition-base);
}

.wizard-steps__item.is-done::before {
  background: var(--progress-node, var(--brand-500));
}

.wizard-steps__item.is-current::before {
  background: var(--progress-node, var(--brand-500));
  box-shadow: 0 0 0 var(--node-ring-w) var(--brand-100);
}

.wizard-steps__bar {
  display: block;
  order: 1;
  flex: 1;
  height: var(--rail-w);
  /* 노드 링 자리만 비우고 이어 붙인다(목록 레일처럼 관통) */
  margin-inline: var(--node-ring-w);
  border-radius: var(--radius-pill);
  background: var(--color-border-strong);
  transition: background var(--transition-base);
}

.wizard-steps__item:last-child .wizard-steps__bar {
  display: none;
}

.wizard-steps__item.is-done .wizard-steps__bar {
  background: var(--brand-500);
}

/* 등급을 고른 뒤: 지나온 구간들이 길 전체 그라데이션을 나눠 보인다 */
.wizard-steps--graded .wizard-steps__item.is-done .wizard-steps__bar {
  background: var(--progress-rail-h);
  background-size: calc(var(--seg-k, 1) * 100%) 100%;
  background-position: var(--seg-p, 0%) 0;
}

.wizard-steps__label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.wizard-title {
  font-size: var(--text-2xl);
  font-weight: var(--weight-heavy);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.review-form__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

/* ── 섹션 — 카드 대신 여백. 수정 모드는 섹션 사이 선 ── */
.section-head {
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.review-form__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.review-form__section + .review-form__section {
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border);
}

/* ── 필드 ── */
.review-form__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.review-form__field--inline {
  flex: 1;
  min-width: 0;
}

.review-form__field--grow {
  flex: 2;
}

/* 한 줄에 선 입력칸들의 작은 라벨 — 값이 채워져도 칸이 무엇인지 보이게 */
.review-form__sublabel {
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
}

.review-form__field--stepper {
  flex: 1;
  min-width: 0;
}

.review-form__row {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.review-form__label {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
}

/* ── 입력 ── */
.review-form__input,
.review-form__select,
.review-form__textarea {
  width: 100%;
  box-sizing: border-box;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-control-border);
  border-radius: var(--control-radius);
  font-size: var(--text-md);
  color: var(--color-text);
  background: var(--color-surface);
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
  min-height: var(--control-height);
  max-width: 100%;
}

.review-form__input::placeholder,
.review-form__textarea::placeholder {
  color: var(--color-text-muted);
}

.review-form__suffix-wrap {
  position: relative;
}

.review-form__input--suffix {
  padding-right: var(--space-10);
}

.review-form__suffix {
  position: absolute;
  top: 50%;
  right: var(--space-4);
  transform: translateY(-50%);
  font-size: var(--text-md);
  color: var(--color-text-sub);
  pointer-events: none;
}

.review-form__empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.review-form__empty-text {
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.wizard-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.wizard-bar__theme {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  margin-inline: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-sub);
}

.wizard-bar__poster {
  --row-poster: var(--thumb-width-xs);
  flex: none;
  display: flex;
}

.wizard-bar__theme-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wizard-bar__theme-text strong {
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

/* 모바일은 왼쪽 칼럼 테마 카드를 숨기고 머리 한 줄로 */
.wizard-side {
  display: contents;
}

.wizard-theme.wizard-theme--side {
  display: none;
}

.wizard-theme__slot {
  display: grid;
  place-items: center;
  flex: none;
  width: var(--thumb-width-lg);
  aspect-ratio: 2 / 3;
  border-radius: var(--radius-sm);
  background: var(--color-sunken);
  color: var(--color-text-muted);
}

.wizard-theme__slot svg {
  width: var(--icon-md);
  height: var(--icon-md);
}

.wizard-theme__hint {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.draft-dialog__theme {
  margin-block: var(--space-4);
}

.wizard-theme {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.wizard-theme__text {
  min-width: 0;
}

.wizard-theme__vendor {
  font-size: var(--text-sm);
  color: var(--color-text-sub);
}

.wizard-theme__name {
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.wizard-steps__value,
.wizard-steps__marker,
.edit-sections {
  display: none;
}

.review-form__hint {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.review-form__input:focus,
.review-form__select:focus,
.review-form__textarea:focus {
  outline: none;
  border-color: var(--brand-500);
  box-shadow: var(--control-focus-ring);
}

.review-form__textarea {
  resize: vertical;
  min-height: var(--textarea-min);
}

/* 한줄평: 내용에 맞춰 자동 높이(JS) — 수동 리사이즈·스크롤 없이 전체 문장이 보이게 */
.review-form__summary {
  resize: none;
  overflow: hidden;
  line-height: var(--leading-normal);
}

.review-form__counter {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  text-align: right;
}

/* ── 칩 row ── */
.review-form__chip-row {
  display: flex;
  gap: var(--space-2);
}

/* ── 스포일러 카드 ── */
.review-form__spoiler-card {
  position: relative;
  padding: var(--space-3) var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.review-form__spoiler-card--active::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: var(--space-1);
  background: var(--brand-500);
}

.review-form__spoiler-label {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  cursor: pointer;
}

.review-form__checkbox {
  width: var(--icon-sm);
  height: var(--icon-sm);
  accent-color: var(--brand-500);
}

.review-form__spoiler-hint {
  padding-top: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

/* ── 에러 ── */
.review-form__field-error {
  font-size: var(--text-sm);
  color: var(--color-error);
}

/* 카드 안 안내가 오류로 바뀔 때: 색만이 아니라 띠·아이콘으로도 구분한다 */
.review-form__field-error--banner {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-error-bg);
}

.review-form__error-icon {
  flex: none;
  width: var(--icon-sm);
  height: var(--icon-sm);
}

/* ── 인라인 방 등록 ── */
.review-form__add-room-toggle {
  align-self: flex-start;
  min-height: var(--touch-min);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--brand-600);
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  text-align: left;
  transition: color var(--transition-fast);
}

.review-form__add-room-toggle:hover {
  color: var(--brand-600);
}

.review-form__room-mini {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

/* ── 하단 바 — 이전(보조) + 다음/저장(주) ── */
.review-form__footer {
  position: sticky;
  bottom: 0;
  z-index: 5;
  display: flex;
  gap: var(--space-2);
  margin: auto calc(var(--page-gutter) * -1) 0;
  /* 탭바가 없는 몰입형 화면에서 저장 버튼이 홈 인디케이터에 가리지 않도록 safe-area 반영 */
  padding: var(--space-3) var(--page-gutter) calc(var(--space-3) + env(safe-area-inset-bottom, 0px));
  background: var(--color-bg);
  box-shadow: 0 -1px 0 var(--color-border);
}

.review-form__prev {
  flex: 0 0 auto;
  min-width: var(--footer-prev-width);
}

.review-form__next {
  flex: 1;
}

/* ── expand 애니메이션 ── */
.expand-enter-active,
.expand-leave-active {
  transition: max-height var(--transition-base), opacity var(--transition-base);
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  max-height: 0;
  opacity: 0;
}

.expand-enter-to,
.expand-leave-from {
  max-height: var(--expand-max);
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .expand-enter-active,
  .expand-leave-active {
    transition: none;
  }
}

/* ── 사진 재시도 ── */
.review-form__photo-actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

/* ── 임시 저장 복원 — 모바일 하단 시트, 데스크톱 중앙 ── */
.draft-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: var(--color-overlay);
}

.draft-dialog {
  width: 100%;
  padding: var(--space-6) var(--page-gutter) calc(var(--space-6) + env(safe-area-inset-bottom, 0px));
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  background: var(--color-surface);
}

.draft-dialog__title {
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.draft-dialog__desc {
  margin-top: var(--space-1);
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.draft-dialog__actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-6);
}

@media (min-width: 640px) {
  .draft-overlay {
    align-items: center;
  }

  .draft-dialog {
    max-width: var(--dialog-width);
    padding: var(--space-6);
    border-radius: var(--radius-xl);
  }
}

/* ── 데스크톱: 왼쪽 단계 목록 + 오른쪽 질문·입력 ── */
@media (min-width: 1024px) {
  .review-form {
    min-height: 0;
    display: grid;
    grid-template-columns: var(--wizard-steps-width) minmax(0, var(--form-max));
    grid-template-areas:
      'bar bar'
      'steps main';
    column-gap: var(--space-12);
    row-gap: var(--space-6);
    align-items: start;
  }

  .review-form--edit {
    grid-template-areas: 'steps main';
  }

  .edit-sections {
    display: flex;
    flex-direction: column;
  }

  .review-form__field--fixed-theme {
    display: none;
  }

  /* 디딤돌 5개가 흩어지지 않게 */
  .review-form__trail {
    max-width: var(--expand-max);
  }

  .wizard-bar__count {
    display: none;
  }

  .wizard-theme--side .wizard-theme__name {
    font-size: var(--text-lg);
    font-weight: var(--weight-heavy);
  }

  .edit-sections__link {
    display: flex;
    align-items: center;
    min-height: var(--touch-min);
    /* 활성 막대가 포스터 왼쪽 끝과 같은 선에 서도록 바깥으로 빼지 않는다 */
    padding: 0 var(--space-3);
    border-radius: var(--control-radius);
    font-size: var(--text-md);
    color: var(--color-text-sub);
    text-decoration: none;
  }

  .edit-sections__link:hover {
    background: var(--color-sunken);
    color: var(--color-text);
  }

  /* 지금 보고 있는 섹션 — 굵게 + 왼쪽 브랜드 막대(레일 굵기) */
  .edit-sections__link.is-active {
    border-radius: 0 var(--control-radius) var(--control-radius) 0;
    box-shadow: inset var(--rail-w) 0 0 var(--brand-500);
    font-weight: var(--weight-bold);
    color: var(--color-text);
  }

  .wizard-bar {
    grid-area: bar;
  }

  .wizard-bar__theme {
    display: none;
  }

  .wizard-side {
    grid-area: steps;
    position: sticky;
    top: var(--space-8);
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
  }

  .wizard-theme.wizard-theme--side {
    display: flex;
    align-items: flex-end;
  }

  .wizard-steps {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-4);
  }

  .wizard-steps__item::before {
    display: none;
  }

  .wizard-steps__item {
    position: relative;
    display: grid;
    grid-template-columns: var(--marker-size) 1fr;
    grid-template-rows: auto auto;
    column-gap: var(--space-3);
    row-gap: 0;
    align-items: center;
  }

  /* 단계 표지를 잇는 세로 레일 — 지나온 구간은 브랜드색 */
  .wizard-steps__bar,
  .wizard-steps__item:last-child .wizard-steps__bar {
    display: block;
    position: absolute;
    left: calc(var(--marker-size) / 2 - var(--rail-w) / 2);
    top: calc(var(--marker-size) + var(--space-1));
    bottom: calc(var(--space-4) * -1 + var(--space-1));
    width: var(--rail-w);
    height: auto;
    margin: 0;
  }

  .wizard-steps__item:last-child .wizard-steps__bar {
    display: none;
  }

  .wizard-steps__marker {
    display: grid;
    place-items: center;
    width: var(--marker-size);
    height: var(--marker-size);
    border: var(--border-strong-w) solid var(--color-border-strong);
    border-radius: var(--radius-pill);
    font-size: var(--text-sm);
    font-weight: var(--weight-bold);
    color: var(--color-text-muted);
  }

  .wizard-steps__marker svg {
    width: var(--icon-xs);
    height: var(--icon-xs);
  }

  .wizard-steps__item.is-done .wizard-steps__marker {
    border-color: transparent;
    background: var(--progress-node, var(--color-selected-bg));
    color: var(--color-selected-text);
  }

  /* 등급을 고른 뒤 지나온 표지는 등급 색 위 흰 체크 */
  /* 등급 색 위 체크는 디딤돌 숫자와 같은 규칙(--color-text) — 풀길 초록 위에서도 3:1 이상 */
  .wizard-steps--graded .wizard-steps__item.is-done .wizard-steps__marker {
    color: var(--color-text);
  }

  .wizard-steps--graded .wizard-steps__item.is-done .wizard-steps__bar {
    background: var(--progress-rail-v);
    background-size: 100% calc(var(--seg-k, 1) * 100%);
    background-position: 0 var(--seg-p, 0%);
  }

  .wizard-steps__item.is-current .wizard-steps__marker {
    border-color: transparent;
    background: var(--brand-500);
    color: var(--paper);
  }

  .wizard-steps__label {
    position: static;
    width: auto;
    height: auto;
    overflow: visible;
    clip: auto;
    font-size: var(--text-md);
    color: var(--color-text-muted);
  }

  .wizard-steps__item.is-done .wizard-steps__label {
    color: var(--color-text-sub);
  }

  .wizard-steps__item.is-current .wizard-steps__label {
    font-weight: var(--weight-bold);
    color: var(--color-text);
  }

  /* 값 줄은 늘 자리를 잡아 단계 사이 간격을 고르게 */
  .wizard-steps__value {
    grid-column: 2;
    display: flex;
    align-items: center;
    gap: var(--space-1);
    min-height: 1.5em;
    font-size: var(--text-sm);
    color: var(--color-text-sub);
  }

  .review-form__main {
    grid-area: main;
  }

  .wizard-title {
    font-size: var(--text-3xl);
  }

  .review-form__footer {
    margin-inline: 0;
    padding-inline: 0;
  }
}
</style>
