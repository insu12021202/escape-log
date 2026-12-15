<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSessionStore } from "@/app/stores/session";
import { ERRORS } from "@/shared/lib/messages";
import AppButton from "@/shared/ui/AppButton.vue";
import { ExclamationCircleIcon } from "@heroicons/vue/20/solid";
import {
  TRAIL_STEPS,
  getTrailStepColor,
} from "@/entities/review/lib/trail-grade";

const session = useSessionStore();
const router = useRouter();
const route = useRoute();

const mode = ref<"login" | "signup">("login");
const email = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);
const signupDone = ref(false);
const termsAgreed = ref(false);
const privacyAgreed = ref(false);

/** 가입 시에만 양쪽 동의 필요. */
const canSubmit = computed(
  () => mode.value === "login" || (termsAgreed.value && privacyAgreed.value),
);

/**
 * 로그인 후 복귀할 경로. router 가드에서 ?redirect=/share/abc 식으로 보존.
 * Open redirect 방지: 같은 origin(슬래시로 시작 + 슬래시슬래시 아님)만 허용.
 */
function safeRedirect(): string {
  const raw = route.query.redirect;
  if (typeof raw !== "string") return "/";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

/** Supabase 인증 에러 원문을 사용자 친화 한국어로 변환. */
function mapAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "이메일 또는 비밀번호가 올바르지 않아요";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "이미 가입된 이메일이에요";
  if (m.includes("email not confirmed")) return "메일 인증 후 로그인해 주세요";
  if (m.includes("rate limit") || m.includes("too many"))
    return "잠시 후 다시 시도해 주세요";
  return ERRORS.generic;
}

async function submit() {
  error.value = "";
  loading.value = true;
  try {
    if (mode.value === "login") {
      await session.signInWithEmail(email.value, password.value);
      router.push(safeRedirect());
    } else {
      await session.signUpWithEmail(email.value, password.value);
      try {
        // 이메일 인증 미사용 시 즉시 로그인
        await session.signInWithEmail(email.value, password.value);
        router.push(safeRedirect());
      } catch {
        // 이메일 인증 필요 시 확인 안내 화면 표시
        signupDone.value = true;
      }
    }
  } catch (e) {
    error.value = mapAuthError((e as Error).message);
  } finally {
    loading.value = false;
  }
}

function toggleMode() {
  mode.value = mode.value === "login" ? "signup" : "login";
  error.value = "";
  signupDone.value = false;
}
</script>

<template>
  <div class="login">
    <!-- 데스크톱 왼쪽: 무엇을 하는 곳인지 — 다섯 갈래 길 -->
    <section class="login__intro">
      <p class="login__intro-title">다녀온 방탈출을<br />길로 남겨요</p>
      <p class="login__intro-desc">
        재미는 꽃길부터 흙길까지 다섯 갈래로 기록해요.
      </p>
      <ol class="login__trail" aria-hidden="true">
        <li
          v-for="s in [...TRAIL_STEPS].reverse()"
          :key="s.value"
          class="login__trail-step"
        >
          <span
            class="login__trail-dot"
            :style="{ background: getTrailStepColor(s.value) }"
          />
          <span class="login__trail-name">{{ s.label }}</span>
          <span class="login__trail-hint">{{ s.hint }}</span>
        </li>
      </ol>
    </section>

    <div class="login__panel">
      <header class="login__head">
        <h1 class="login__title">
          {{
            signupDone
              ? "메일을 확인해 주세요"
              : mode === "login"
                ? "로그인"
                : "회원가입"
          }}
        </h1>
        <p v-if="!signupDone" class="login__desc">
          다녀온 방탈출을 길 등급으로 기록하고 지인과 나눠요
        </p>
      </header>

      <!-- 가입 완료 안내 -->
      <div v-if="signupDone" class="login__notice" role="status">
        <p class="login__notice-sub">
          확인 메일을 보냈어요. 메일 인증 후 로그인해 주세요.
        </p>
        <AppButton block @click="toggleMode">로그인하기</AppButton>
      </div>

      <!-- 이메일 폼 -->
      <form v-else class="login__form" @submit.prevent="submit">
        <div class="login__field">
          <label class="login__label" for="login-email">이메일</label>
          <input
            id="login-email"
            v-model="email"
            type="email"
            placeholder="name@example.com"
            class="login__input"
            required
            autocomplete="email"
            :aria-invalid="!!error"
            :aria-describedby="error ? 'login-error' : undefined"
          />
        </div>
        <div class="login__field">
          <label class="login__label" for="login-password">비밀번호</label>
          <input
            id="login-password"
            v-model="password"
            type="password"
            placeholder="6자 이상"
            class="login__input"
            required
            minlength="6"
            :autocomplete="
              mode === 'signup' ? 'new-password' : 'current-password'
            "
            :aria-invalid="!!error"
            :aria-describedby="error ? 'login-error' : undefined"
          />
        </div>
        <p v-if="error" id="login-error" class="login__error" role="alert">
          <ExclamationCircleIcon
            class="login__error-icon"
            aria-hidden="true"
          />{{ error }}
        </p>

        <!-- 회원가입 시 약관·개인정보 동의 -->
        <div v-if="mode === 'signup'" class="login__consent">
          <label class="login__consent-row">
            <input v-model="termsAgreed" type="checkbox" />
            <span>
              <RouterLink
                to="/terms"
                target="_blank"
                rel="noopener"
                class="login__policy-link"
              >
                이용약관
              </RouterLink>
              에 동의해요 (필수)
            </span>
          </label>
          <label class="login__consent-row">
            <input v-model="privacyAgreed" type="checkbox" />
            <span>
              <RouterLink
                to="/privacy"
                target="_blank"
                rel="noopener"
                class="login__policy-link"
              >
                개인정보 처리방침
              </RouterLink>
              에 동의해요 (필수)
            </span>
          </label>
        </div>

        <p
          v-if="mode === 'signup' && !(termsAgreed && privacyAgreed)"
          class="login__hint"
        >
          필수 항목에 모두 동의하면 가입할 수 있어요
        </p>

        <AppButton
          type="submit"
          size="lg"
          block
          :loading="loading"
          :disabled="!canSubmit"
        >
          {{ mode === "login" ? "로그인" : "회원가입" }}
        </AppButton>
      </form>

      <button
        v-if="!signupDone"
        type="button"
        class="login__link-btn"
        @click="toggleMode"
      >
        {{
          mode === "login"
            ? "계정이 없으신가요? 회원가입"
            : "이미 계정이 있으신가요? 로그인"
        }}
      </button>

      <!-- 구분선 -->
      <div v-if="!signupDone" class="login__divider"><span>또는</span></div>

      <!-- Google 로그인 -->
      <AppButton
        v-if="!signupDone"
        variant="secondary"
        size="lg"
        block
        @click="session.signInWithGoogle()"
      >
        <svg
          class="login__google-icon"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        Google로 로그인
      </AppButton>
    </div>
  </div>
</template>

<style scoped>
.login {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  align-items: center;
  padding: var(--space-6) 0 var(--space-10);
}

.login__intro {
  width: 100%;
  max-width: var(--auth-width);
}

/* ── 소개: 모바일은 다섯 점을 잇는 가로 길, 데스크톱은 이름·뜻까지 세로로 ── */
.login__intro-title,
.login__intro-desc {
  display: none;
}

.login__trail {
  position: relative;
  display: flex;
  /* 모바일 가로 사다리는 상세·작성과 같이 흙(왼쪽) → 꽃(오른쪽). DOM은 꽃이 먼저(데스크톱 세로: 꽃이 위) */
  flex-direction: row-reverse;
  gap: var(--space-6);
  width: fit-content;
  margin-bottom: var(--space-5);
  list-style: none;
}

/* 다섯 갈래를 잇는 길 — 목록 레일과 같은 굵기, 구간마다 등급 색으로 딱 끊어 칠한다
   (꽃길→풀꽃길 꽃, 풀꽃길→흙풀길 풀, 흙풀길→흙길 흙) */
.login__trail::before {
  content: "";
  position: absolute;
  top: calc(var(--node-size) / 2 - var(--rail-w) / 2);
  left: var(--space-2);
  right: var(--space-2);
  height: var(--rail-w);
  border-radius: var(--radius-pill);
  background: linear-gradient(
    var(--trail-direction, to left),
    var(--trail-flower) 0 25%,
    var(--trail-grass) 25% 75%,
    var(--trail-dirt) 75% 100%
  );
}

.login__trail-step {
  position: relative;
  display: flex;
}

/* 모바일: 양끝(꽃길·흙길)만 이름을 붙여 등급 사다리로 읽히게 한다 */
.login__trail-hint {
  display: none;
}

.login__trail-name {
  display: none;
}

.login__trail-step:first-child .login__trail-name,
.login__trail-step:last-child .login__trail-name {
  display: block;
  position: absolute;
  top: calc(100% + var(--space-1));
  left: 0;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
  color: var(--color-text-sub);
}

.login__trail-step:first-child .login__trail-name {
  left: auto;
  right: 0;
}

.login__trail-dot {
  position: relative;
  align-self: center;
  width: var(--node-size);
  height: var(--node-size);
  border-radius: var(--radius-pill);
  box-shadow: 0 0 0 var(--rail-w) var(--color-bg);
}

.login__trail-name {
  font-size: var(--text-xl);
  font-weight: var(--weight-heavy);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.login__trail-hint {
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

/* ── 폼 ── */
.login__panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
  max-width: var(--auth-width);
}

.login__title {
  font-size: var(--text-3xl);
  font-weight: var(--weight-heavy);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.login__head {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.login__desc {
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.login__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.login__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.login__label {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
}

.login__input {
  width: 100%;
  height: var(--control-height);
  padding: 0 var(--space-4);
  border: 1px solid var(--color-control-border);
  border-radius: var(--control-radius);
  background: var(--color-surface);
  font-size: var(--text-base);
  color: var(--color-text);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.login__input[aria-invalid="true"] {
  border-color: var(--color-error);
}

.login__input::placeholder {
  color: var(--color-text-muted);
}

.login__input:focus {
  outline: none;
  border-color: var(--brand-500);
  box-shadow: var(--control-focus-ring);
}

.login__error {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-error);
}

.login__error-icon {
  flex: none;
  width: var(--icon-xs);
  height: var(--icon-xs);
}

.login__hint {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.login__consent {
  display: flex;
  flex-direction: column;
}

.login__consent-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--touch-min);
  font-size: var(--text-md);
  color: var(--color-text-sub);
  cursor: pointer;
}

.login__consent-row input {
  flex-shrink: 0;
  width: var(--icon-sm);
  height: var(--icon-sm);
  accent-color: var(--brand-500);
}

.login__policy-link {
  font-weight: var(--weight-semibold);
  color: var(--brand-600);
  text-decoration: underline;
  text-underline-offset: var(--underline-offset);
}

.login__link-btn {
  align-self: center;
  min-height: var(--touch-min);
  padding: 0 var(--space-2);
  border: none;
  background: none;
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--brand-600);
  cursor: pointer;
}

.login__link-btn:hover {
  text-decoration: underline;
  text-underline-offset: var(--underline-offset);
}

.login__divider {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.login__divider::before,
.login__divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: var(--color-border);
}

.login__google-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}

.login__notice {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.login__notice-sub {
  font-size: var(--text-md);
  line-height: var(--leading-normal);
  color: var(--color-text-sub);
}

/* ── 데스크톱: 왼쪽 길 소개 + 오른쪽 폼 ── */
@media (min-width: 1024px) {
  .login {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-16);
    padding: var(--space-16) 0;
  }

  .login__intro {
    flex: 1;
    max-width: var(--auth-width);
  }

  .login__intro-title {
    display: block;
    margin-bottom: var(--space-3);
    font-size: var(--text-4xl);
    font-weight: var(--weight-heavy);
    line-height: var(--leading-tight);
    letter-spacing: var(--tracking-tighter);
    color: var(--color-text);
  }

  .login__intro-desc {
    display: block;
    text-wrap: balance;
    margin-bottom: var(--space-10);
    font-size: var(--text-lg);
    color: var(--color-text-sub);
  }

  /* 점·이름·뜻 세 열을 목록 전체에서 함께 맞춘다 */
  .login__trail {
    display: grid;
    grid-template-columns: var(--node-size) auto 1fr;
    align-items: baseline;
    gap: var(--space-5) var(--space-4);
    margin-bottom: 0;
  }

  .login__trail::before {
    --trail-direction: to bottom;
    top: var(--space-2);
    bottom: var(--space-2);
    left: calc(var(--node-size) / 2 - var(--rail-w) / 2);
    right: auto;
    width: var(--rail-w);
    height: auto;
  }

  .login__trail-step {
    display: contents;
  }

  .login__trail-name,
  .login__trail-hint,
  .login__trail-step:first-child .login__trail-name,
  .login__trail-step:last-child .login__trail-name {
    display: inline;
    position: static;
  }

  .login__trail-name,
  .login__trail-step:first-child .login__trail-name,
  .login__trail-step:last-child .login__trail-name {
    font-size: var(--text-xl);
    font-weight: var(--weight-heavy);
    color: var(--color-text);
  }

  .login__desc {
    display: none;
  }

  .login__panel {
    padding: var(--space-8);
    border-radius: var(--radius-xl);
    background: var(--color-surface);
  }
}
</style>
