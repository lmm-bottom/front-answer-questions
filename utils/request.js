// 基于 uni.request 的请求封装
import { BASE_URL } from './config.js'
import { getAccessToken, getRefreshToken, setAccessToken, setRefreshToken, clearToken } from './auth.js'

// 刷新中的 Promise（防止并发重复刷新）
let refreshingPromise = null

/**
 * 用 refreshToken 换新的 accessToken/refreshToken
 * @returns {Promise<boolean>} 是否刷新成功
 */
function refreshToken() {
	if (refreshingPromise) {
		return refreshingPromise
	}
	refreshingPromise = new Promise((resolve) => {
		const rt = getRefreshToken()
		if (!rt) {
			resolve(false)
			return
		}
		uni.request({
			url: BASE_URL + '/api/user/refresh',
			method: 'POST',
			data: { refreshToken: rt },
			header: { 'Content-Type': 'application/json' },
			success: (res) => {
				const body = res.data
				if (body && body.code === 0 && body.data) {
					setAccessToken(body.data.accessToken)
					setRefreshToken(body.data.refreshToken)
					resolve(true)
				} else {
					clearToken()
					resolve(false)
				}
			},
			fail: () => {
				resolve(false)
			},
			complete: () => {
				refreshingPromise = null
			}
		})
	})
	return refreshingPromise
}

/**
 * 统一请求方法
 * @param {Object} options { url, method, data, auth }
 * @returns {Promise<any>} 直接返回后端 data 字段
 */
export function request(options) {
	const {
		url,
		method = 'GET',
		data = {},
		auth = false,
		showLoading = true
	} = options

	const doRequest = () => {
		return new Promise((resolve, reject) => {
			const header = {
				'Content-Type': 'application/json'
			}
			if (auth) {
				const token = getAccessToken()
				if (token) {
					header['Authorization'] = 'Bearer ' + token
				}
			}

			uni.request({
				url: BASE_URL + url,
				method,
				data,
				header,
				success: (res) => {
					const body = res.data
					if (body && body.code === 0) {
						resolve(body.data)
					} else if (res.statusCode === 401 || (body && body.code === 401)) {
						// token 失效：走刷新逻辑
						handleUnauthorized(url, method, data, auth, resolve, reject)
					} else {
						const msg = (body && body.message) || '请求失败'
						uni.showToast({ title: msg, icon: 'none' })
						reject(body)
					}
				},
				fail: (err) => {
					uni.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
					reject(err)
				}
			})
		})
	}

	// 处理 401：刷新后重试一次
	const handleUnauthorized = (url, method, data, auth, resolve, reject) => {
		refreshToken().then((ok) => {
			if (ok) {
				// 刷新成功，重试原请求
				doRequest().then(resolve).catch(reject)
			} else {
				clearToken()
				uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
				reject({ code: 401, message: '登录已过期' })
			}
		})
	}

	return new Promise((resolve, reject) => {
		if (showLoading) {
			uni.showLoading({ title: '加载中...', mask: true })
		}
		doRequest().then(
			(res) => {
				if (showLoading) uni.hideLoading()
				resolve(res)
			},
			(err) => {
				if (showLoading) uni.hideLoading()
				reject(err)
			}
		)
	})
}

// 快捷方法
export const get = (url, data, options = {}) => request({ url, method: 'GET', data, ...options })
export const post = (url, data, options = {}) => request({ url, method: 'POST', data, ...options })
export const del = (url, data, options = {}) => request({ url, method: 'DELETE', data, ...options })
