// 全局环境配置
// 切换环境：修改下方 ENV 即可（'dev' | 'prod'），无需改其它代码
// 生产环境 BASE_URL 需要填写真实的 https 域名，并在微信小程序后台配置 request 合法域名

// 当前环境
const ENV = 'dev'

// 各环境后端接口地址
const ENV_CONFIG = {
	// 开发环境
	dev: {
		// 开发者工具模拟器：用 127.0.0.1
		// 真机调试：改成电脑局域网 IP（如 http://192.168.199.57:8080），手机与电脑同一 WiFi
		BASE_URL: 'http://127.0.0.1:8080'
	},
	// 生产环境（正式上线，需 https 域名）
	prod: {
		BASE_URL: 'https://api.example.com'
	}
}

const config = ENV_CONFIG[ENV] || ENV_CONFIG.dev

export const BASE_URL = config.BASE_URL

// WebSocket 地址：由 BASE_URL 推导，切换环境时自动同步
export const WS_BASE_URL = config.BASE_URL.replace(/^http/, 'ws')

// 当前环境标识（可选，调试用）
export const ENV_NAME = ENV
