import { defineStore } from 'pinia'
import { getRemindersApi } from '@/api/library'

export const useAppStore = defineStore('app', {
  state: () => ({
    sidebarCollapsed: false,
    reminders: { overdue: 0, dueSoon: 0, active: 0 }
  }),
  actions: {
    toggleSidebar() {
      this.sidebarCollapsed = !this.sidebarCollapsed
    },
    async loadReminders() {
      try {
        this.reminders = await getRemindersApi()
      } catch {
        /* 静默失败，不打断页面 */
      }
    }
  }
})
