<template>
	<view class="home-page">
		<!-- 顶部 -->
		<view class="header">
			<view class="header-left">
				<image class="logo" src="/static/app-logo.png" mode="aspectFit"></image>
				<text class="app-name">AI 闯关学习</text>
			</view>
			<uni-icons type="settings" size="22" color="#333333"></uni-icons>
		</view>

		<!-- 用户信息卡 -->
		<view class="user-card">
			<image class="avatar" :src="userInfo.avatar || '/static/app-logo.png'" mode="aspectFill"></image>
			<view class="user-mid">
				<text class="nickname">{{ userInfo.username || '闯关小达人' }}</text>
				<view class="level-tag">
					<text class="level-text">Lv.{{ userInfo.level || 1 }}</text>
				</view>
			</view>
			<view class="exp-box">
				<text class="exp-num">{{ userInfo.exp || 0 }}</text>
				<text class="exp-label">经验值</text>
			</view>
		</view>

		<!-- 学习入口卡片 -->
		<view class="hero-card">
			<text class="hero-title">今天想学什么？</text>
			<text class="hero-sub">输入知识点，AI 帮你出题</text>
			<view class="search-box">
				<uni-icons type="search" size="20" color="#999999"></uni-icons>
				<input
					class="search-input"
					type="text"
					v-model="keyword"
					placeholder="例：初中物理-力学"
					placeholder-class="placeholder"
					confirm-type="search"
					@confirm="startChallenge"
				/>
			</view>
			<button class="btn-start" @click="startChallenge">开始闯关</button>
		</view>

		<!-- 最近学习 -->
		<view class="section" v-if="recentList.length > 0">
			<view class="section-header">
				<text class="section-title">最近学习</text>
			</view>
			<view class="recent-card" v-for="(item, idx) in recentList" :key="idx">
				<view class="recent-info">
					<text class="recent-name">{{ item.name }}</text>
					<text class="recent-level">第 {{ item.level }} 关</text>
				</view>
				<view class="recent-right">
					<view class="progress-box">
						<view class="progress-track">
							<view class="progress-fill" :style="{ width: item.progress + '%' }"></view>
						</view>
						<text class="progress-text">{{ item.progress }}%</text>
					</view>
					<view class="btn-continue">继续</view>
				</view>
			</view>
		</view>

		<!-- 热门闯关主题 -->
		<view class="section">
			<view class="section-header">
				<text class="section-title">热门闯关主题</text>
			</view>
			<view class="hot-grid">
				<view class="hot-item" v-for="(item, idx) in hotList" :key="idx" @click="goHot(item)">
					<view class="hot-icon">
						<uni-icons :type="item.icon" size="28" color="#4a7dff"></uni-icons>
					</view>
					<text class="hot-name">{{ item.name }}</text>
					<text class="hot-desc">{{ item.desc }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getAccessToken } from '../../utils/auth.js'
	import { getUserInfo } from '../../api/user.js'

	export default {
		data() {
			return {
				keyword: '',
				userInfo: {},
				recentList: [
					{ name: '高中数学-函数', level: 3, progress: 60 },
					{ name: '考研英语-词汇', level: 1, progress: 20 }
				],
				hotList: [
					{ name: '雅思词汇', desc: '高频核心词', icon: 'compose', code: 'ielts_vocabulary' },
					{ name: '考研政治', desc: '时政要点', icon: 'flag' },
					{ name: '四六级阅读', desc: '阅读技巧', icon: 'paperclip' },
					{ name: '初中物理', desc: '力学专题', icon: 'fire-filled' }
				]
			}
		},
		onShow() {
			// 未登录则跳转登录页
			if (!getAccessToken()) {
				uni.reLaunch({ url: '/pages/login/login' })
				return
			}
			this.loadUserInfo()
		},
		methods: {
			// 拉取最新用户信息：优先请求后端，失败降级读本地缓存
			async loadUserInfo() {
				try {
					const info = await getUserInfo()
					this.userInfo = info
					uni.setStorageSync('userInfo', info)
				} catch (e) {
					// 请求失败时降级读缓存
					const cached = uni.getStorageSync('userInfo')
					if (cached) {
						this.userInfo = cached
					}
				}
			},
			startChallenge() {
				if (!this.keyword) {
					uni.showToast({ title: '请输入想学的知识点', icon: 'none' })
					return
				}
				// 传递知识点到闯关页
				uni.setStorageSync('pendingKnowledge', this.keyword)
				uni.switchTab({ url: '/pages/challenge/challenge' })
			},
			goHot(item) {
				// 雅思词汇进入词汇学习主页，其余热门主题保持原有直达逻辑
				if (item.code) {
					uni.navigateTo({ url: '/pages/topic/topic' })
					return
				}
				uni.setStorageSync('pendingKnowledge', item.name)
				uni.switchTab({ url: '/pages/challenge/challenge' })
			}
		}
	}
</script>

<style lang="scss" scoped>
	.home-page {
		min-height: 100vh;
		background: #f7f8fa;
		padding-bottom: 40rpx;
	}

	/* 顶部 */
	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 24rpx 40rpx;
		background: #ffffff;
	}

	.header-left {
		display: flex;
		align-items: center;
	}

	.logo {
		width: 56rpx;
		height: 56rpx;
		border-radius: 14rpx;
		margin-right: 16rpx;
	}

	.app-name {
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
	}

	/* 用户信息卡 */
	.user-card {
		display: flex;
		align-items: center;
		margin: 24rpx 32rpx;
		background: #ffffff;
		border-radius: 20rpx;
		padding: 28rpx 32rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
	}

	.avatar {
		width: 96rpx;
		height: 96rpx;
		border-radius: 50%;
		margin-right: 24rpx;
		background: #eef2ff;
	}

	.user-mid {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.nickname {
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
	}

	.level-tag {
		margin-top: 10rpx;
		align-self: flex-start;
		padding: 4rpx 18rpx;
		background: linear-gradient(135deg, #4a7dff 0%, #6ea0ff 100%);
		border-radius: 24rpx;
	}

	.level-text {
		font-size: 22rpx;
		color: #ffffff;
	}

	.exp-box {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.exp-num {
		font-size: 40rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.exp-label {
		margin-top: 4rpx;
		font-size: 22rpx;
		color: #999999;
	}

	/* 学习入口 */
	.hero-card {
		margin: 24rpx 32rpx;
		background: linear-gradient(135deg, #4a7dff 0%, #6ea0ff 100%);
		border-radius: 24rpx;
		padding: 40rpx 36rpx;
		box-shadow: 0 8rpx 24rpx rgba(74, 125, 255, 0.3);
	}

	.hero-title {
		display: block;
		font-size: 40rpx;
		font-weight: bold;
		color: #ffffff;
	}

	.hero-sub {
		display: block;
		margin-top: 12rpx;
		font-size: 26rpx;
		color: rgba(255, 255, 255, 0.85);
	}

	.search-box {
		display: flex;
		align-items: center;
		height: 88rpx;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 0 24rpx;
		margin-top: 32rpx;
	}

	.search-input {
		flex: 1;
		margin-left: 16rpx;
		font-size: 28rpx;
		color: #333333;
	}

	.placeholder {
		color: #bbbbbb;
	}

	.btn-start {
		margin-top: 28rpx;
		height: 88rpx;
		line-height: 88rpx;
		background: #ffffff;
		color: #4a7dff;
		font-size: 32rpx;
		font-weight: bold;
		border-radius: 44rpx;
	}

	/* 区块 */
	.section {
		margin: 32rpx 32rpx 0;
	}

	.section-header {
		margin-bottom: 20rpx;
	}

	.section-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
	}

	/* 最近学习 */
	.recent-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 28rpx 24rpx;
		margin-bottom: 20rpx;
	}

	.recent-info {
		display: flex;
		flex-direction: column;
	}

	.recent-name {
		font-size: 30rpx;
		font-weight: 500;
		color: #333333;
	}

	.recent-level {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #999999;
	}

	.recent-right {
		display: flex;
		align-items: center;
	}

	.progress-box {
		display: flex;
		align-items: center;
		margin-right: 24rpx;
	}

	.progress-track {
		width: 140rpx;
		height: 12rpx;
		background: #eeeeee;
		border-radius: 6rpx;
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		background: #4a7dff;
		border-radius: 6rpx;
	}

	.progress-text {
		margin-left: 12rpx;
		font-size: 22rpx;
		color: #999999;
	}

	.btn-continue {
		padding: 10rpx 28rpx;
		background: #eef2ff;
		color: #4a7dff;
		font-size: 26rpx;
		border-radius: 30rpx;
	}

	/* 热门主题 */
	.hot-grid {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
	}

	.hot-item {
		width: 48%;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 28rpx 24rpx;
		margin-bottom: 20rpx;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.hot-icon {
		width: 80rpx;
		height: 80rpx;
		background: #eef2ff;
		border-radius: 20rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 16rpx;
	}

	.hot-name {
		font-size: 28rpx;
		font-weight: 500;
		color: #333333;
	}

	.hot-desc {
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #999999;
	}
</style>
