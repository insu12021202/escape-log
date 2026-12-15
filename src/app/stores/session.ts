import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/shared/api/supabase'
import { clearUserScopedStorage } from '@/shared/lib/storage-keys'

export const useSessionStore = defineStore('session', () => {
  const user = ref<User | null>(null)
  const ready = ref(false)

  async function init() {
    const { data } = await supabase.auth.getSession()
    user.value = data.session?.user ?? null
    ready.value = true

    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
    })
  }

  async function signInWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
  }

  async function signInWithEmail(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  async function signUpWithEmail(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error
    return data
  }

  async function signOut() {
    await supabase.auth.signOut()
    user.value = null
    clearUserScopedStorage()
    // 서비스 워커가 저장한 REST 응답(이전 사용자 데이터)을 지운다. 이름은 vite.config.ts runtimeCaching과 같아야 한다
    if ('caches' in globalThis) await caches.delete('supabase-api-cache').catch(() => false)
  }

  return { user, ready, init, signInWithGoogle, signInWithEmail, signUpWithEmail, signOut }
})
