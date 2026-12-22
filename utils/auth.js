// token 存取：accessToken（短效）+ refreshToken（长效）
const ACCESS_TOKEN_KEY = 'accessToken'
const REFRESH_TOKEN_KEY = 'refreshToken'

export function getAccessToken() {
	return uni.getStorageSync(ACCESS_TOKEN_KEY) || ''
}

export function setAccessToken(token) {
	uni.setStorageSync(ACCESS_TOKEN_KEY, token)
}

export function getRefreshToken() {
	return uni.getStorageSync(REFRESH_TOKEN_KEY) || ''
}

export function setRefreshToken(token) {
	uni.setStorageSync(REFRESH_TOKEN_KEY, token)
}

// 兼容旧代码的别名
export function getToken() {
	return getAccessToken()
}

export function setToken(token) {
	setAccessToken(token)
}

export function clearToken() {
	uni.removeStorageSync(ACCESS_TOKEN_KEY)
	uni.removeStorageSync(REFRESH_TOKEN_KEY)
}
