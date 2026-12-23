import { defineStore } from 'pinia'
import { loginApi, getProfileApi, resetSystemApi } from '@/api/library'

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('booknest_user') || 'null')
  } catch {
    return null
  }
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('booknest_token') || '',
    user: readUser()
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token),
    displayName: (state) => state.user?.name || '管理员',
    role: (state) => state.user?.role || '图书管理员'
  },
  actions: {
    async login(form) {
      const data = await loginApi(form)
      this.token = data.token
      this.user = data.user
      localStorage.setItem('booknest_token', data.token)
      localStorage.setItem('booknest_user', JSON.stringify(data.user))
      return data
    },
    async fetchProfile() {
      if (!this.token) return null
      const data = await getProfileApi()
      this.user = data.user
      localStorage.setItem('booknest_user', JSON.stringify(data.user))
      return data.user
    },
    logout() {
      this.token = ''
      this.user = null
      localStorage.removeItem('booknest_token')
      localStorage.removeItem('booknest_user')
      sessionStorage.removeItem('booknest_redirect')
    },
    async resetDemoData() {
      await resetSystemApi()
    }
  }
})
