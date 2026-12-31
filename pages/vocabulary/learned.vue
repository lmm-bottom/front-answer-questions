<template>
	<view class="page">
		<view class="header-card">
			<text class="header-title">已学单词</text>
			<text class="header-desc">共 {{ words.length }} 个已学单词，点击查看单词详情</text>
			<input
				class="search-box"
				v-model="keyword"
				placeholder="搜索单词或释义"
				confirm-type="search"
			/>
		</view>

		<view v-if="loading" class="state-tip">正在加载已学单词...</view>
		<view v-else-if="loadError" class="state-tip">
			<text>加载失败：{{ loadError }}</text>
			<button class="btn-outline" @click="load">重新加载</button>
		</view>
		<view v-else-if="!words.length" class="empty-card">
			<text>还没有学过单词，先去学习一组新词吧</text>
		</view>
		<view v-else-if="!filteredWords.length" class="empty-card">
			<text>没有匹配的单词</text>
		</view>

		<view v-else class="word-list">
			<view
				class="word-card"
				v-for="item in filteredWords"
				:key="item.vocabularyId"
				@click="goDetail(item)"
			>
				<view class="word-head">
					<view class="word-title-row">
						<text class="word">{{ item.word }}</text>
						<text class="phonetic">{{ item.phonetic }}</text>
					</view>
					<text class="arrow">›</text>
				</view>
				<text class="meaning">{{ item.meaning }}</text>
				<view class="meta-row">
					<text class="meta-item" :class="item.masteryLevel >= 3 ? 'mastered' : ''">掌握度 {{ item.masteryLevel || 0 }}/5</text>
					<text class="meta-item" v-if="item.wrongCount">错 {{ item.wrongCount }} 次</text>
					<text class="meta-item plain">{{ categoryText(item.category) }}</text>
				</view>
				<text class="time-text" v-if="item.nextReviewTime">下次复习：{{ formatTime(item.nextReviewTime) }}</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { getLearnedWords } from '../../api/vocabulary.js'

	export default {
		data() {
			return {
				words: [],
				keyword: '',
				loading: true,
				loadError: ''
			}
		},
		computed: {
			filteredWords() {
				const kw = this.keyword.trim().toLowerCase()
				if (!kw) return this.words
				return this.words.filter(w =>
					(w.word || '').toLowerCase().includes(kw)
					|| (w.meaning || '').toLowerCase().includes(kw)
				)
			}
		},
		onShow() {
			this.load()
		},
		methods: {
			async load() {
				this.loading = true
				this.loadError = ''
				try {
					const res = await getLearnedWords()
					this.words = (res && res.words) || []
				} catch (e) {
					this.words = []
					this.loadError = (e && e.message) || '无法连接后端服务'
					console.error('[learned] 加载已学单词失败：', e)
				} finally {
					this.loading = false
				}
			},
			categoryText(category) {
				return category || '未分类'
			},
			formatTime(time) {
				if (!time) return '-'
				return String(time).replace('T', ' ').slice(0, 16)
			},
			goDetail(item) {
				uni.navigateTo({ url: '/pages/vocabulary/detail?vocabularyId=' + item.vocabularyId })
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
		padding: 28rpx;
		margin-bottom: 24rpx;
	}

	.header-title {
		display: block;
		font-size: 36rpx;
		font-weight: bold;
		color: #333333;
	}

	.header-desc {
		display: block;
		margin: 12rpx 0 20rpx;
		font-size: 24rpx;
		color: #666666;
	}

	.search-box {
		height: 72rpx;
		background: #ffffff;
		border-radius: 36rpx;
		padding: 0 28rpx;
		font-size: 26rpx;
		color: #333333;
	}

	.state-tip, .empty-card {
		margin-top: 120rpx;
		text-align: center;
		font-size: 28rpx;
		color: #999999;
	}

	.btn-outline {
		margin-top: 32rpx;
		height: 80rpx;
		line-height: 80rpx;
		background: #ffffff;
		color: #4a7dff;
		font-size: 28rpx;
		border-radius: 40rpx;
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
		align-items: center;
		justify-content: space-between;
	}

	.word-title-row {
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

	.arrow {
		font-size: 40rpx;
		color: #cccccc;
	}

	.meaning {
		display: block;
		margin-top: 12rpx;
		font-size: 28rpx;
		color: #333333;
		line-height: 1.5;
	}

	.meta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
		margin-top: 18rpx;
	}

	.meta-item {
		font-size: 22rpx;
		color: #ff9500;
		background: #fff7e6;
		border-radius: 16rpx;
		padding: 6rpx 16rpx;
	}

	.meta-item.mastered {
		color: #07c160;
		background: #e8f9f0;
	}

	.meta-item.plain {
		color: #666666;
		background: #f2f3f5;
	}

	.time-text {
		display: block;
		margin-top: 16rpx;
		font-size: 20rpx;
		color: #999999;
	}
</style>
