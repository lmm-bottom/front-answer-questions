<template>
	<view class="register-page">
		<!-- 标题 -->
		<view class="header">
			<text class="title">创建账号</text>
			<text class="slogan">开启你的 AI 闯关学习之旅</text>
		</view>

		<!-- 注册卡片 -->
		<view class="card">
			<uni-forms ref="form" :modelValue="form" :rules="rules" label-position="top">
				<uni-forms-item label="用户名" name="username" required>
					<uni-easyinput
						v-model="form.username"
						prefixIcon="person"
						placeholder="4-20 位字母、数字或下划线"
						:clearable="true"
						:maxlength="20"
					/>
				</uni-forms-item>
				<uni-forms-item label="密码" name="password" required>
					<uni-easyinput
						v-model="form.password"
						type="password"
						prefixIcon="locked"
						placeholder="6-20 位密码"
						:clearable="true"
						:maxlength="20"
					/>
				</uni-forms-item>
				<uni-forms-item label="确认密码" name="confirmPassword" required>
					<uni-easyinput
						v-model="form.confirmPassword"
						type="password"
						prefixIcon="locked"
						placeholder="请再次输入密码"
						:clearable="true"
						:maxlength="20"
					/>
				</uni-forms-item>
				<uni-forms-item label="手机号（选填）" name="phone">
					<uni-easyinput
						v-model="form.phone"
						type="number"
						prefixIcon="phone"
						placeholder="11 位手机号"
						:clearable="true"
						:maxlength="11"
					/>
				</uni-forms-item>

				<uni-forms-item name="agree">
					<uni-data-checkbox
						v-model="form.agree"
						:localdata="agreeOptions"
						mode="tag"
					/>
				</uni-forms-item>
			</uni-forms>

			<button class="btn-register" :loading="loading" :disabled="loading" @click="handleRegister">
				注 册
			</button>

			<view class="row-center">
				<text class="link" @click="goLogin">已有账号？去登录</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { register } from '../../api/user.js'

	export default {
		data() {
			return {
				form: {
					username: '',
					password: '',
					confirmPassword: '',
					phone: '',
					agree: []
				},
				agreeOptions: [
					{ text: '我已阅读并同意《用户协议》和《隐私政策》', value: 'agree' }
				],
				rules: {
					username: {
						rules: [
							{ required: true, errorMessage: '请输入用户名' },
							{ minLength: 4, maxLength: 20, errorMessage: '用户名长度需在 4-20 位之间' }
						]
					},
					password: {
						rules: [
							{ required: true, errorMessage: '请输入密码' },
							{ minLength: 6, maxLength: 20, errorMessage: '密码长度需在 6-20 位之间' }
						]
					},
					confirmPassword: {
						rules: [
							{ required: true, errorMessage: '请再次输入密码' },
							{
								validateFunction: (rule, value, data, callback) => {
									if (value !== data.password) {
										callback('两次输入的密码不一致')
									}
									return true
								}
							}
						]
					},
					phone: {
						rules: [
							{
								pattern: '^$|^1\\d{10}$',
								errorMessage: '手机号格式不正确'
							}
						]
					},
					agree: {
						rules: [{ required: true, errorMessage: '请先勾选同意协议' }]
					}
				},
				loading: false
			}
		},
		methods: {
			async handleRegister() {
				const valid = await this.$refs.form.validate().catch(() => false)
				if (!valid) return

				this.loading = true
				try {
					await register({
						username: this.form.username,
						password: this.form.password,
						phone: this.form.phone || ''
					})
					uni.showToast({ title: '注册成功', icon: 'success' })
					setTimeout(() => {
						uni.navigateBack()
					}, 800)
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.loading = false
				}
			},

			goLogin() {
				uni.navigateBack()
			}
		}
	}
</script>

<style lang="scss" scoped>
	.register-page {
		min-height: 100vh;
		background: linear-gradient(180deg, #eef2ff 0%, #f7f8fa 40%);
		padding: 0 48rpx;
		box-sizing: border-box;
	}

	.header {
		display: flex;
		flex-direction: column;
		padding-top: 100rpx;
		margin-bottom: 50rpx;
	}

	.title {
		font-size: 48rpx;
		font-weight: bold;
		color: #333333;
	}

	.slogan {
		margin-top: 16rpx;
		font-size: 26rpx;
		color: #999999;
	}

	.card {
		background: #ffffff;
		border-radius: 24rpx;
		padding: 48rpx 40rpx 40rpx;
		box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.06);
	}

	.btn-register {
		margin-top: 16rpx;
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

	.row-center {
		display: flex;
		justify-content: center;
		margin-top: 28rpx;
	}

	.link {
		font-size: 26rpx;
		color: #4a7dff;
	}
</style>
