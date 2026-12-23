import axios from 'axios'
import { ElMessage } from 'element-plus'
import { setupMock } from '@/mock'

/**
 * Axios 实例：baseURL 指向 /api，
 * 开发与演示环境由自定义 Adapter（src/mock）拦截并返回模拟数据，
 * 接入真实后端时只需移除 setupMock(request) 并修改 baseURL 即可。
 */
const request = axios.create({
  baseURL: '/api',
  timeout: 8000
})

setupMock(request)

request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('booknest_token')
    if (token) config.headers.Authorization = token
    return config
  },
  (error) => Promise.reject(error)
)

request.interceptors.response.use(
  (response) => {
    const body = response.data
    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code === 0) return body.data
      ElMessage.error(body.message || '请求失败')
      return Promise.reject(new Error(body.message || '请求失败'))
    }
    return body
  },
  (error) => {
    const status = error?.response?.status
    const message = error?.response?.data?.message || error?.message || '网络异常，请稍后重试'
    ElMessage.error(message)
    if (status === 401) {
      localStorage.removeItem('booknest_token')
      localStorage.removeItem('booknest_user')
      if (!window.location.hash.startsWith('#/login')) {
        window.location.hash = '#/login'
      }
    }
    return Promise.reject(error)
  }
)

export default request
