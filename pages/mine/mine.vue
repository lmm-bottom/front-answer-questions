<template>
	<view class="page">
		<!-- 用户信息卡 -->
		<view class="user-card">
			<image class="avatar" :src="userInfo.avatar || '/static/app-logo.png'" mode="aspectFill"></image>
			<view class="user-info">
				<view class="name-row">
					<text class="nickname">{{ userInfo.username || '闯关小达人' }}</text>
					<view class="level-badge">
						<text class="level-text">Lv.{{ userInfo.level || 1 }}</text>
					</view>
				</view>
				<text class="title-tag">{{ levelTitle }}</text>
				<text class="exp-text">经验值：{{ userInfo.exp || 0 }}/{{ nextLevelExp }}</text>
				<view class="exp-track">
					<view class="exp-fill" :style="{ width: expPercent + '%' }"></view>
				</view>
				<text class="exp-percent">{{ expPercent }}%</text>
			</view>
		</view>

		<!-- 数据统计 -->
		<view class="stats-card">
			<view class="stat-item">
				<text class="stat-num">{{ stats.totalQuestion }}</text>
				<text class="stat-label">总题数</text>
			</view>
			<view class="stat-divider"></view>
			<view class="stat-item">
				<text class="stat-num">{{ stats.challengeCount }}</text>
				<text class="stat-label">闯关数</text>
			</view>
			<view class="stat-divider"></view>
			<view class="stat-item">
				<text class="stat-num">{{ stats.continuousDays }}</text>
				<text class="stat-label">连续天</text>
			</view>
		</view>

		<!-- 学习记录 -->
		<view class="section">
			<view class="section-header">
				<text class="section-title">学习记录</text>
				<text class="section-more" v-if="records.length > 0" @click="goReport">查看全部</text>
			</view>
			<view class="record-card" v-for="(item, idx) in records" :key="item.id || idx">
				<view class="record-left">
					<text class="record-date">{{ formatTime(item.createTime) }}</text>
					<text class="record-name">{{ item.knowledge || '未命名知识点' }}</text>
				</view>
				<text class="record-rate">正确率 {{ item.correctRate || 0 }}%</text>
			</view>
			<view class="record-empty" v-if="records.length === 0">
				<text class="empty-text">暂无学习记录，去闯关吧～</text>
			</view>
		</view>

		<!-- 错题本入口 -->
		<view class="section">
			<view class="entry-card" @click="goWrongBook">
				<view class="entry-left">
					<text class="entry-icon">📕</text>
					<text class="entry-title">错题本</text>
				</view>
				<text class="entry-sub">收藏的题目都在这里</text>
				<uni-icons type="right" size="16" color="#cccccc"></uni-icons>
			</view>
		</view>

		<!-- 设置 -->
		<view class="section">
			<view class="section-header">
				<text class="section-title">设置</text>
			</view>
			<view class="setting-card">
				<view class="setting-item" @click="onSetting('通知设置')">
					<text class="setting-text">通知设置</text>
					<uni-icons type="right" size="16" color="#cccccc"></uni-icons>
				</view>
				<view class="setting-item" @click="clearCache">
					<text class="setting-text">清除缓存</text>
					<uni-icons type="right" size="16" color="#cccccc"></uni-icons>
				</view>
				<view class="setting-item" @click="onSetting('关于我们')">
					<text class="setting-text">关于我们</text>
					<uni-icons type="right" size="16" color="#cccccc"></uni-icons>
				</view>
			</view>
			<button class="logout-btn" @click="logout">退出登录</button>
		</view>
	</view>
</template>

<script>
	import { clearToken } from '../../utils/auth.js'
	import { listRecords } from '../../api/challenge.js'

	export default {
		data() {
			return {
				userInfo: {},
				// 下一等级所需经验（简化规则，后续接真实升级规则）
				nextLevelExp: 1000,
				// 统计：由真实报告数据计算
				stats: {
					totalQuestion: 0,
					challengeCount: 0,
					continuousDays: 0
				},
				records: []
			}
		},
		computed: {
			levelTitle() {
				const level = this.userInfo.level || 1
				if (level >= 5) return '学习达人'
				if (level >= 3) return '进阶学者'
				return '新手入门'
			},
			expPercent() {
				const exp = this.userInfo.exp || 0
				const pct = Math.floor((exp / this.nextLevelExp) * 100)
				return pct > 100 ? 100 : pct
			}
		},
		onShow() {
			this.loadUserInfo()
			this.loadRecords()
		},
		methods: {
			loadUserInfo() {
				const info = uni.getStorageSync('userInfo')
				if (info) {
					this.userInfo = info
				}
			},
			async loadRecords() {
				try {
					const list = await listRecords() || []
					this.records = list
					// 由真实报告数据计算统计
					this.stats.challengeCount = list.length
					this.stats.totalQuestion = list.reduce((sum, r) => sum + (r.questionCount || 0), 0)
					this.stats.continuousDays = this.calcContinuousDays(list)
				} catch (e) {
					// 未登录或请求失败时保持空态
				}
			},
			calcContinuousDays(list) {
				// 计算连续闯关天数（按完成日期去重后判断连续）
				if (!list.length) return 0
				const days = [...new Set(list.map(r => this.formatTime(r.createTime)).filter(Boolean))].sort().reverse()
				if (!days.length || !days[0]) return 0
				// 只统计到今天的连续天数
				const today = this.todayStr()
				if (days[0] !== today) return 0
				let count = 0
				const cur = new Date()
				for (let i = 0; ; i++) {
					const d = new Date(cur.getTime() - i * 86400000)
					const s = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
					if (days.includes(s)) {
						count++
					} else {
						break
					}
				}
				return count
			},
			todayStr() {
				const d = new Date()
				return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
			},
			goReport() {
				uni.navigateTo({ url: '/pages/report/report' })
			},
			goWrongBook() {
				uni.navigateTo({ url: '/pages/wrongbook/wrongbook' })
			},
			formatTime(time) {
				if (!time) return ''
				let d
				if (Array.isArray(time)) {
					d = new Date(time[0], time[1] - 1, time[2], time[3] || 0, time[4] || 0, time[5] || 0)
				} else {
					// 后端 LocalDateTime 序列化为 "2026-12-24T15:31:28"，
					// 直接replace('-', '/')会残留 'T'，在 WebView 中解析为 Invalid Date
					const m = String(time).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/)
					if (m) {
						d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))
					} else {
						d = new Date(String(time).replace(/-/g, '/'))
					}
				}
				if (isNaN(d.getTime())) return ''
				const pad = (n) => (n < 10 ? '0' + n : n)
				return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
			},
			onSetting(name) {
				uni.showToast({ title: name + ' 开发中', icon: 'none' })
			},
			clearCache() {
				uni.showModal({
					title: '提示',
					content: '确定要清除本地缓存吗？',
					success: (res) => {
						if (res.confirm) {
							uni.clearStorageSync()
							uni.showToast({ title: '已清除', icon: 'success' })
						}
					}
				})
			},
			logout() {
				uni.showModal({
					title: '提示',
					content: '确定要退出登录吗？',
					success: (res) => {
						if (res.confirm) {
							clearToken()
							uni.removeStorageSync('userInfo')
							uni.reLaunch({ url: '/pages/login/login' })
						}
					}
				})
			}
		}
	}
</script>

<style lang="scss" scoped>
	.page {
		min-height: 100vh;
		background: #f7f8fa;
		padding-bottom: 40rpx;
	}

	/* 用户信息卡 */
	.user-card {
		display: flex;
		align-items: center;
		margin: 24rpx 32rpx;
		padding: 36rpx 32rpx;
		background: linear-gradient(135deg, #4a7dff 0%, #6ea0ff 100%);
		border-radius: 24rpx;
		box-shadow: 0 8rpx 24rpx rgba(74, 125, 255, 0.3);
	}

	.avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		margin-right: 28rpx;
		border: 4rpx solid rgba(255, 255, 255, 0.6);
		background: #ffffff;
	}

	.user-info {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.name-row {
		display: flex;
		align-items: center;
	}

	.nickname {
		font-size: 36rpx;
		font-weight: bold;
		color: #ffffff;
	}

	.level-badge {
		margin-left: 16rpx;
		padding: 4rpx 18rpx;
		background: rgba(255, 255, 255, 0.25);
		border-radius: 24rpx;
	}

	.level-text {
		font-size: 22rpx;
		color: #ffffff;
	}

	.title-tag {
		margin-top: 10rpx;
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.85);
	}

	.exp-text {
		margin-top: 16rpx;
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.9);
	}

	.exp-track {
		margin-top: 12rpx;
		height: 14rpx;
		background: rgba(255, 255, 255, 0.3);
		border-radius: 7rpx;
		overflow: hidden;
	}

	.exp-fill {
		height: 100%;
		background: #ffffff;
		border-radius: 7rpx;
	}

	.exp-percent {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: rgba(255, 255, 255, 0.85);
		align-self: flex-end;
	}

	/* 数据统计 */
	.stats-card {
		display: flex;
		align-items: center;
		margin: 0 32rpx;
		padding: 28rpx 0;
		background: #ffffff;
		border-radius: 20rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
	}

	.stat-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.stat-num {
		font-size: 40rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.stat-label {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #999999;
	}

	.stat-divider {
		width: 1rpx;
		height: 48rpx;
		background: #eeeeee;
	}

	/* 区块 */
	.section {
		margin: 32rpx 32rpx 0;
	}

	.section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 20rpx;
	}

	.section-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
	}

	.section-more {
		font-size: 26rpx;
		color: #4a7dff;
	}

	/* 错题本入口 */
	.entry-card {
		display: flex;
		align-items: center;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 28rpx 24rpx;
	}

	.entry-left {
		display: flex;
		align-items: center;
	}

	.entry-icon {
		font-size: 40rpx;
		margin-right: 16rpx;
	}

	.entry-title {
		font-size: 30rpx;
		font-weight: 500;
		color: #333333;
	}

	.entry-sub {
		flex: 1;
		margin-left: 24rpx;
		font-size: 24rpx;
		color: #999999;
		text-align: right;
		margin-right: 12rpx;
	}

	/* 学习记录 */
	.record-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 28rpx 24rpx;
		margin-bottom: 20rpx;
	}

	.record-left {
		display: flex;
		flex-direction: column;
	}

	.record-date {
		font-size: 22rpx;
		color: #999999;
	}

	.record-name {
		margin-top: 8rpx;
		font-size: 30rpx;
		font-weight: 500;
		color: #333333;
	}

	.record-rate {
		font-size: 26rpx;
		color: #4a7dff;
	}

	.record-empty {
		background: #ffffff;
		border-radius: 16rpx;
		padding: 48rpx 24rpx;
		text-align: center;
	}

	.empty-text {
		font-size: 26rpx;
		color: #bbbbbb;
	}

	/* 设置 */
	.setting-card {
		background: #ffffff;
		border-radius: 16rpx;
		overflow: hidden;
	}

	.setting-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 30rpx 24rpx;
		border-bottom: 1rpx solid #f5f5f5;
	}

	.setting-text {
		font-size: 28rpx;
		color: #333333;
	}

	.logout-btn {
		margin-top: 32rpx;
		height: 88rpx;
		line-height: 88rpx;
		background: #ffffff;
		color: #e64340;
		font-size: 30rpx;
		border-radius: 44rpx;
	}
</style>
