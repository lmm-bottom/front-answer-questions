<template>
	<view class="page">
		<view class="header">
			<view>
				<text class="title">雅思词汇</text>
				<text class="subtitle">从核心词汇开始，逐步提升词汇量</text>
			</view>
			<view class="header-entries">
				<text class="entry-link" @click="goLearned">已学单词 ›</text>
				<text class="entry-link" @click="goMastery">掌握情况 ›</text>
			</view>
		</view>

		<view class="stats-row">
			<view class="stat-card" @click="goLearned">
				<text class="stat-num">{{ overview.learnedCount || 0 }}</text>
				<text class="stat-label">已学习单词 ›</text>
			</view>
			<view class="stat-card">
				<text class="stat-num">{{ overview.masteredCount || 0 }}</text>
				<text class="stat-label">已掌握单词</text>
			</view>
		</view>

		<view class="plan-card">
			<view class="plan-head">
				<text class="plan-title">今日学习计划</text>
				<text class="plan-badge" :class="{ done: todayDone }">{{ todayDone ? '今日已完成' : '今日待完成' }}</text>
			</view>
			<text class="plan-desc">新词 {{ overview.todayTargetNew || 10 }} 个</text>
			<view class="plan-track">
				<view class="plan-fill" :style="{ width: todayProgress + '%' }"></view>
			</view>
			<button class="btn-primary" @click="startToday">开始今日学习</button>
		</view>

		<view class="section-title">词汇分类</view>
		<view class="category-grid">
			<view
				class="category-card"
				v-for="item in categories"
				:key="item.code"
				@click="goCategory(item)"
			>
				<text class="category-name">{{ item.name }}</text>
				<text class="category-desc">{{ item.description }}（{{ item.wordCount }}）</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { getVocabularyOverview } from '../../api/vocabulary.js'

	export default {
		data() {
			return {
				overview: {},
				categories: []
			}
		},
		computed: {
			todayDone() {
				const o = this.overview
				return (o.todayNewDone || 0) >= (o.todayTargetNew || 10)
			},
			todayProgress() {
				const o = this.overview
				const target = o.todayTargetNew || 10
				const done = Math.min(target, o.todayNewDone || 0)
				return target ? Math.floor(done * 100 / target) : 0
			}
		},
		onShow() {
			this.loadOverview()
		},
		methods: {
			async loadOverview() {
				try {
					const res = await getVocabularyOverview()
					this.overview = res || {}
					this.categories = (res && res.categories) || []
				} catch (e) {
					// 错误提示已在 request 封装里处理
				}
			},
			startToday() {
				uni.navigateTo({ url: '/pages/vocabulary/study?categoryCode=high_frequency&mode=daily' })
			},
			goCategory(item) {
				if (item.code === 'wrong_words') {
					uni.navigateTo({ url: '/pages/vocabulary/wrong' })
					return
				}
				uni.navigateTo({ url: '/pages/vocabulary/study?categoryCode=' + item.code + '&mode=daily' })
			},
			goLearned() {
				uni.navigateTo({ url: '/pages/vocabulary/learned' })
			},
			goMastery() {
				uni.navigateTo({ url: '/pages/vocabulary/mastery' })
			}
		}
	}
</script>

<style lang="scss" scoped>
	.page {
		min-height: 100vh;
		background: #f7f8fa;
		padding: 32rpx;
		box-sizing: border-box;
	}

	.header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		margin-bottom: 32rpx;
	}

	.title {
		display: block;
		font-size: 44rpx;
		font-weight: bold;
		color: #333333;
	}

	.subtitle {
		display: block;
		margin-top: 10rpx;
		font-size: 24rpx;
		color: #999999;
	}

	.header-entries {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8rpx;
	}

	.entry-link {
		font-size: 24rpx;
		color: #4a7dff;
		padding: 4rpx 0;
	}

	.stats-row {
		display: flex;
		gap: 20rpx;
		margin-bottom: 24rpx;
	}

	.stat-card {
		flex: 1;
		background: #eef2ff;
		border-radius: 20rpx;
		padding: 28rpx 24rpx;
		display: flex;
		flex-direction: column;
	}

	.stat-num {
		font-size: 52rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.stat-label {
		margin-top: 12rpx;
		font-size: 24rpx;
		color: #666666;
	}

	.plan-card {
		background: #eef2ff;
		border-radius: 20rpx;
		padding: 28rpx 24rpx;
		margin-bottom: 36rpx;
	}

	.plan-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.plan-title {
		font-size: 30rpx;
		font-weight: bold;
		color: #333333;
	}

	.plan-badge {
		font-size: 20rpx;
		color: #4a7dff;
		background: #ffffff;
		border-radius: 20rpx;
		padding: 6rpx 16rpx;
	}

	.plan-badge.done {
		color: #07c160;
	}

	.plan-desc {
		display: block;
		margin-top: 18rpx;
		font-size: 24rpx;
		color: #666666;
	}

	.plan-track {
		margin: 20rpx 0 28rpx;
		height: 12rpx;
		background: #dbe4ff;
		border-radius: 6rpx;
		overflow: hidden;
	}

	.plan-fill {
		height: 100%;
		background: #4a7dff;
		border-radius: 6rpx;
		transition: width 0.3s;
	}

	.btn-primary {
		height: 84rpx;
		line-height: 84rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 30rpx;
		font-weight: 500;
		border-radius: 42rpx;
		box-shadow: 0 8rpx 20rpx rgba(74, 125, 255, 0.28);
	}

	.section-title {
		font-size: 30rpx;
		font-weight: bold;
		color: #333333;
		margin-bottom: 20rpx;
	}

	.category-grid {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
	}

	.category-card {
		width: 48%;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 28rpx 24rpx;
		margin-bottom: 20rpx;
		box-sizing: border-box;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
		display: flex;
		flex-direction: column;
	}

	.category-name {
		font-size: 28rpx;
		font-weight: bold;
		color: #333333;
	}

	.category-desc {
		margin-top: 10rpx;
		font-size: 22rpx;
		color: #999999;
	}
</style>
