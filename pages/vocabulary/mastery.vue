<template>
	<view class="page">
		<view class="stats-grid">
			<view class="stat-card">
				<text class="stat-num">{{ mastery.totalWords || 0 }}</text>
				<text class="stat-label">词库总数</text>
			</view>
			<view class="stat-card">
				<text class="stat-num">{{ mastery.learnedCount || 0 }}</text>
				<text class="stat-label">已学习</text>
			</view>
			<view class="stat-card">
				<text class="stat-num">{{ mastery.masteredCount || 0 }}</text>
				<text class="stat-label">已掌握</text>
			</view>
			<view class="stat-card">
				<text class="stat-num warn">{{ mastery.wrongWordCount || 0 }}</text>
				<text class="stat-label">错词待复习</text>
			</view>
		</view>

		<view class="section-card">
			<text class="section-title">掌握程度分布</text>
			<view class="level-row" v-for="level in 6" :key="level">
				<text class="level-label">{{ level - 1 }} 级</text>
				<view class="level-track">
					<view class="level-fill" :style="{ width: levelPercent(level - 1) + '%' }"></view>
				</view>
				<text class="level-num">{{ levelCount(level - 1) }}</text>
			</view>
		</view>

		<view class="section-card">
			<text class="section-title">分类掌握情况</text>
			<view class="cat-row" v-for="cat in mastery.categories || []" :key="cat.code">
				<view class="cat-head">
					<text class="cat-name">{{ cat.name }}</text>
					<text class="cat-rate">已学掌握率 {{ cat.masteredRate }}%</text>
				</view>
				<view class="cat-track">
					<view class="cat-fill" :style="{ width: cat.learnedRate + '%' }"></view>
				</view>
				<text class="cat-sub">学习进度 {{ cat.learnedRate }}% · 已学 {{ cat.learned }} / 共 {{ cat.total }} 词 · 已掌握 {{ cat.mastered }}</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { getVocabularyMastery } from '../../api/vocabulary.js'

	export default {
		data() {
			return {
				mastery: {}
			}
		},
		onShow() {
			this.load()
		},
		methods: {
			async load() {
				try {
					const res = await getVocabularyMastery()
					this.mastery = res || {}
				} catch (e) {
					// 错误提示已在 request 封装里处理
				}
			},
			levelCount(level) {
				const d = this.mastery.levelDistribution || {}
				return d[level] || d[String(level)] || 0
			},
			levelPercent(level) {
				const learned = this.mastery.learnedCount || 0
				return learned ? Math.round(this.levelCount(level) * 100 / learned) : 0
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

	.stats-grid {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		margin-bottom: 28rpx;
	}

	.stat-card {
		width: 48%;
		background: #eef2ff;
		border-radius: 20rpx;
		padding: 28rpx 24rpx;
		margin-bottom: 20rpx;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
	}

	.stat-num {
		font-size: 48rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.stat-num.warn {
		color: #ff9500;
	}

	.stat-label {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #666666;
	}

	.section-card {
		background: #ffffff;
		border-radius: 20rpx;
		padding: 28rpx;
		margin-bottom: 24rpx;
	}

	.section-title {
		display: block;
		font-size: 30rpx;
		font-weight: bold;
		color: #333333;
		margin-bottom: 24rpx;
	}

	.level-row {
		display: flex;
		align-items: center;
		margin-bottom: 18rpx;
	}

	.level-label {
		width: 60rpx;
		font-size: 24rpx;
		color: #666666;
	}

	.level-track {
		flex: 1;
		height: 16rpx;
		background: #f2f3f5;
		border-radius: 8rpx;
		overflow: hidden;
	}

	.level-fill {
		height: 100%;
		background: #4a7dff;
		border-radius: 8rpx;
	}

	.level-num {
		width: 60rpx;
		text-align: right;
		font-size: 24rpx;
		color: #666666;
	}

	.cat-row {
		margin-bottom: 28rpx;
	}

	.cat-head {
		display: flex;
		justify-content: space-between;
		margin-bottom: 12rpx;
	}

	.cat-name {
		font-size: 26rpx;
		font-weight: 500;
		color: #333333;
	}

	.cat-rate {
		font-size: 24rpx;
		color: #4a7dff;
	}

	.cat-track {
		height: 14rpx;
		background: #f2f3f5;
		border-radius: 7rpx;
		overflow: hidden;
	}

	.cat-fill {
		height: 100%;
		background: #4a7dff;
		border-radius: 7rpx;
	}

	.cat-sub {
		display: block;
		margin-top: 10rpx;
		font-size: 22rpx;
		color: #999999;
	}
</style>
