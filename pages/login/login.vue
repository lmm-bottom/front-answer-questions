<template>
	<view class="login-page">
		<!-- 品牌区 -->
		<view class="brand">
			<image class="logo" src="/static/app-logo.png" mode="aspectFit"></image>
			<text class="title">AI 闯关学习</text>
			<text class="slogan">输入知识点，AI 帮你出题闯关</text>
		</view>

		<!-- 登录卡片 -->
		<view class="card">
			<uni-forms ref="form" :modelValue="form" label-position="top">
				<uni-forms-item label="用户名" name="username" required>
					<uni-easyinput
						v-model="form.username"
						prefixIcon="person"
						placeholder="请输入用户名"
						:clearable="true"
					/>
				</uni-forms-item>
				<uni-forms-item label="密码" name="password" required>
					<uni-easyinput
						v-model="form.password"
						type="password"
						prefixIcon="locked"
						placeholder="请输入密码"
						:clearable="true"
					/>
				</uni-forms-item>
			</uni-forms>

			<button class="btn-login" :loading="loading" :disabled="loading" @click="handleLogin">
				登 录
			</button>

			<view class="row-between">
				<text class="link" @click="goRegister">没有账号？去注册</text>
				<text class="link-grey">忘记密码</text>
			</view>
		</view>

		<!-- 微信登录 -->
		<view class="wx-area">
			<view class="divider">
				<view class="line"></view>
				<text class="divider-text">其他登录方式</text>
				<view class="line"></view>
			</view>
			<view class="wx-btn" @click="handleWxLogin">
				<uni-icons type="weixin" size="36" color="#ffffff"></uni-icons>
				<text class="wx-text">微信一键登录</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { login, wxLogin, getUserInfo } from '../../api/user.js'
	import { setAccessToken, setRefreshToken, getAccessToken } from '../../utils/auth.js'

	export default {
		data() {
			return {
				form: {
					username: '',
					password: ''
				},
				rules: {
					username: {
						rules: [{ required: true, errorMessage: '请输入用户名' }]
					},
					password: {
						rules: [{ required: true, errorMessage: '请输入密码' }]
					}
				},
				loading: false
			}
		},
		onShow() {
			// 已登录则自动跳转首页，避免刷新后停留在登录页
			if (getAccessToken()) {
				uni.switchTab({ url: '/pages/index/index' })
			}
		},
		methods: {
			// 账号密码登录
			async handleLogin() {
				const valid = await this.$refs.form.validate().catch(() => false)
				if (!valid) return

				this.loading = true
				try {
					const res = await login(this.form)
					setAccessToken(res.accessToken)
					setRefreshToken(res.refreshToken)
					// 登录成功后加载用户信息
					await this.loadUserInfo()
					uni.showToast({ title: '登录成功', icon: 'success' })
					setTimeout(() => {
						uni.switchTab({ url: '/pages/index/index' })
					}, 600)
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.loading = false
				}
			},

			// 微信一键登录
			handleWxLogin() {
				// #ifdef MP-WEIXIN
				uni.login({
					provider: 'weixin',
					success: async (loginRes) => {
						try {
							const res = await wxLogin(loginRes.code)
							setAccessToken(res.accessToken)
							setRefreshToken(res.refreshToken)
							// 登录成功后加载用户信息
							await this.loadUserInfo()
							uni.showToast({ title: '登录成功', icon: 'success' })
							setTimeout(() => {
								uni.switchTab({ url: '/pages/index/index' })
							}, 600)
						} catch (e) {
							// 错误提示已在 request 封装里处理
						}
					},
					fail: () => {
						uni.showToast({ title: '微信登录失败', icon: 'none' })
					}
				})
				// #endif

				// #ifndef MP-WEIXIN
				uni.showToast({ title: '请在微信小程序中使用微信登录', icon: 'none' })
				// #endif
			},

			goRegister() {
				uni.navigateTo({ url: '/pages/register/register' })
			},

			// 登录成功后拉取用户信息并缓存
			async loadUserInfo() {
				try {
					const info = await getUserInfo()
					uni.setStorageSync('userInfo', info)
				} catch (e) {
					// 拉取失败不阻塞登录流程，用户信息为空
				}
			}
		}
	}
</script>

<style lang="scss" scoped>
	.login-page {
		min-height: 100vh;
		background: linear-gradient(180deg, #eef2ff 0%, #f7f8fa 40%);
		padding: 0 48rpx;
		box-sizing: border-box;
	}

	/* 品牌区 */
	.brand {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 140rpx;
		margin-bottom: 60rpx;
	}

	.logo {
		width: 160rpx;
		height: 160rpx;
		border-radius: 36rpx;
		margin-bottom: 32rpx;
		box-shadow: 0 12rpx 32rpx rgba(74, 125, 255, 0.28);
	}

	.title {
		font-size: 48rpx;
		font-weight: bold;
		color: #333333;
		letter-spacing: 2rpx;
	}

	.slogan {
		margin-top: 16rpx;
		font-size: 26rpx;
		color: #999999;
	}

	/* 卡片 */
	.card {
		background: #ffffff;
		border-radius: 24rpx;
		padding: 48rpx 40rpx 40rpx;
		box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.06);
	}

	.btn-login {
		margin-top: 24rpx;
		height: 92rpx;
		line-height: 92rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 32rpx;
		font-weight: 500;
		border-radius: 46rpx;
		letter-spacing: 8rpx;
		box-shadow: 0 8rpx 20rpx rgba(74, 125, 255, 0.35);
	}

	.row-between {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 28rpx;
	}

	.link {
		font-size: 26rpx;
		color: #4a7dff;
	}

	.link-grey {
		font-size: 26rpx;
		color: #999999;
	}

	/* 微信区 */
	.wx-area {
		margin-top: 80rpx;
	}

	.divider {
		display: flex;
		align-items: center;
		margin-bottom: 40rpx;
	}

	.line {
		flex: 1;
		height: 1rpx;
		background: #e5e5e5;
	}

	.divider-text {
		margin: 0 24rpx;
		font-size: 24rpx;
		color: #bbbbbb;
	}

	.wx-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 92rpx;
		background: #07c160;
		border-radius: 46rpx;
		box-shadow: 0 8rpx 20rpx rgba(7, 193, 96, 0.3);
	}

	.wx-text {
		margin-left: 16rpx;
		font-size: 32rpx;
		color: #ffffff;
	}
</style>
