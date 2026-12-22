// 用户相关接口
import { get, post } from '../utils/request.js'

// 账号密码登录
export function login(data) {
	return post('/api/user/login', data)
}

// 注册
export function register(data) {
	return post('/api/user/register', data)
}

// 微信静默登录（code 换 token）
export function wxLogin(code) {
	return post('/api/user/wx-login', { code })
}

// 获取当前登录用户信息（需 token）
export function getUserInfo() {
	return get('/api/user/info', {}, { auth: true })
}

// 刷新令牌（用 refreshToken 换新 accessToken + refreshToken）
export function refreshToken(refreshToken) {
	return post('/api/user/refresh', { refreshToken })
}
