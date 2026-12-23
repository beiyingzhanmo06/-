import request from './request'

/* ----------------------------- 认证 ----------------------------- */
export const loginApi = (data) => request.post('/auth/login', data)
export const getProfileApi = () => request.get('/auth/profile')

/* ----------------------------- 概览 ----------------------------- */
export const getDashboardApi = () => request.get('/dashboard')
export const getRemindersApi = () => request.get('/system/reminders')
export const resetSystemApi = () => request.post('/system/reset')

/* ----------------------------- 图书 ----------------------------- */
export const getBooksApi = (params) => request.get('/books', { params })
export const getBookApi = (id) => request.get(`/books/${id}`)
export const createBookApi = (data) => request.post('/books', data)
export const updateBookApi = (id, data) => request.put(`/books/${id}`, data)
export const deleteBookApi = (id) => request.delete(`/books/${id}`)

/* ----------------------------- 分类 ----------------------------- */
export const getCategoriesApi = () => request.get('/categories')
export const createCategoryApi = (data) => request.post('/categories', data)
export const updateCategoryApi = (id, data) => request.put(`/categories/${id}`, data)
export const deleteCategoryApi = (id) => request.delete(`/categories/${id}`)

/* ----------------------------- 读者 ----------------------------- */
export const getReadersApi = (params) => request.get('/readers', { params })
export const getReaderApi = (id) => request.get(`/readers/${id}`)
export const createReaderApi = (data) => request.post('/readers', data)
export const updateReaderApi = (id, data) => request.put(`/readers/${id}`, data)
export const deleteReaderApi = (id) => request.delete(`/readers/${id}`)

/* ----------------------------- 借阅 ----------------------------- */
export const getBorrowsApi = (params) => request.get('/borrows', { params })
export const borrowBookApi = (data) => request.post('/borrows', data)
export const returnBookApi = (id) => request.post(`/borrows/${id}/return`)
export const renewBookApi = (id) => request.post(`/borrows/${id}/renew`)
