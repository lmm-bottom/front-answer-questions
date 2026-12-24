<template>
	<view class="page">
		<view class="header-card">
			<text class="header-title">我的错词本</text>
			<text class="header-desc">共 {{ words.length }} 个待复习错词，反复练习直到掌握</text>
			<button class="btn-primary" :disabled="!words.length" @click="goWrongQuiz">针对错词闯关</button>
		</view>

		<view v-if="loading" class="state-tip">正在加载错词...</view>
		<view v-else-if="!words.length" class="empty-card">
			<text>暂无错词，继续保持！</text>
		</view>

		<view v-else class="word-list">
			<view class="word-card" v-for="item in words" :key="item.vocabularyId">
				<view class="word-head">
					<text class="word">{{ item.word }}</text>
					<text class="phonetic">{{ item.phonetic }}</text>
				</view>
				<text class="meaning">{{ item.meaning }}</text>
				<view class="meta-row">
					<text class="meta-item">错误 {{ item.wrongCount || 0 }} 次</text>
					<text class="meta-item">掌握度 {{ item.masteryLevel || 0 }}/5</text>
				</view>
				<view class="time-row">
					<text>最近错误：{{ formatTime(item.lastWrongTime) }}</text>
					<text>下次复习：{{ formatTime(item.nextReviewTime) }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getWrongWords } from '../../api/vocabulary.js'

	export default {
		data() {
			return {
				words: [],
				loading: true
			}
		},
		onShow() {
			this.load()
		},
		methods: {
			async load() {
				this.loading = true
				try {
					const res = await getWrongWords()
					this.words = (res && res.words) || []
				} catch (e) {
					this.words = []
				} finally {
					this.loading = false
				}
			},
			formatTime(time) {
				if (!time) return '-'
				return String(time).replace('T', ' ').slice(0, 16)
			},
			goWrongQuiz() {
				uni.navigateTo({ url: '/pages/vocabulary/quiz?categoryCode=wrong_words' })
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

	.header-card {
		background: #eef2ff;
		border-radius: 20rpx;
		padding: 32rpx;
		margin-bottom: 28rpx;
	}

	.header-title {
		display: block;
		font-size: 38rpx;
		font-weight: bold;
		color: #333333;
	}

	.header-desc {
		display: block;
		margin: 12rpx 0 28rpx;
		font-size: 24rpx;
		color: #666666;
	}

	.btn-primary {
		height: 84rpx;
		line-height: 84rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 30rpx;
		border-radius: 42rpx;
	}

	.btn-primary[disabled] {
		background: #c0c4cc;
	}

	.state-tip, .empty-card {
		margin-top: 120rpx;
		text-align: center;
		font-size: 28rpx;
		color: #999999;
	}

	.word-card {
		background: #ffffff;
		border-radius: 20rpx;
		padding: 28rpx;
		margin-bottom: 20rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
	}

	.word-head {
		display: flex;
		align-items: baseline;
		gap: 16rpx;
	}

	.word {
		font-size: 36rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.phonetic {
		font-size: 22rpx;
		color: #999999;
	}

	.meaning {
		display: block;
		margin-top: 12rpx;
		font-size: 28rpx;
		color: #333333;
	}

	.meta-row {
		display: flex;
		gap: 24rpx;
		margin-top: 18rpx;
	}

	.meta-item {
		font-size: 22rpx;
		color: #ff9500;
		background: #fff7e6;
		border-radius: 16rpx;
		padding: 6rpx 16rpx;
	}

	.time-row {
		display: flex;
		justify-content: space-between;
		margin-top: 16rpx;
		font-size: 20rpx;
		color: #999999;
	}
</style>
