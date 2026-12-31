<template>
	<view class="page">
		<view v-if="loading" class="state-tip">正在加载单词详情...</view>

		<view v-else-if="loadError" class="state-tip">
			<text>加载失败：{{ loadError }}</text>
			<button class="btn-outline" @click="load">重新加载</button>
		</view>

		<view v-else-if="!word.vocabularyId" class="state-tip">
			<text>单词不存在</text>
		</view>

		<view v-else class="detail-card">
			<view class="word-head">
				<view class="word-title-row">
					<text class="word">{{ word.word }}</text>
					<text class="word-type" :class="word.newWord ? 'is-new' : 'is-learned'">{{ word.newWord ? '未学' : '已学' }}</text>
				</view>
				<text class="pos-tag">{{ posText(word.partOfSpeech) }}</text>
			</view>
			<text class="phonetic">{{ word.phonetic }}</text>
			<text class="category-line">{{ word.category || '未分类' }} · 难度 {{ word.difficulty || '-' }}</text>

			<view class="block">
				<text class="block-label">释义</text>
				<text class="meaning">{{ word.meaning }}</text>
			</view>

			<view class="block" v-if="word.exampleSentence">
				<text class="block-label">例句</text>
				<text class="example">{{ word.exampleSentence }}</text>
				<text class="example-cn" v-if="word.exampleTranslation">{{ word.exampleTranslation }}</text>
			</view>

			<view class="block" v-if="collocations.length">
				<text class="block-label">常见搭配</text>
				<text class="collocation" v-for="(c, i) in collocations" :key="i">• {{ c }}</text>
			</view>

			<view class="block">
				<text class="block-label">我的学习情况</text>
				<view class="info-row">
					<text class="info-label">记忆状态</text>
					<text class="memory-tag" :class="statusClass(word.status)">{{ statusText(word.status) }}</text>
				</view>
				<view class="info-row">
					<text class="info-label">掌握程度</text>
					<text class="info-value">{{ word.masteryLevel || 0 }} / 5</text>
				</view>
				<view class="info-row">
					<text class="info-label">累计错误</text>
					<text class="info-value">{{ word.wrongCount || 0 }} 次</text>
				</view>
				<view class="info-row" v-if="word.lastWrongTime">
					<text class="info-label">最近错误</text>
					<text class="info-value">{{ formatTime(word.lastWrongTime) }}</text>
				</view>
				<view class="info-row" v-if="word.nextReviewTime">
					<text class="info-label">下次复习</text>
					<text class="info-value">{{ formatTime(word.nextReviewTime) }}</text>
				</view>
			</view>

			<view class="block">
				<text class="block-label">重新标记掌握状态</text>
				<view class="mark-btns">
					<button class="mark-btn unknown" @click="mark(1)">不认识</button>
					<button class="mark-btn fuzzy" @click="mark(2)">模糊</button>
					<button class="mark-btn known" @click="mark(3)">认识</button>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getWordDetail, markWord } from '../../api/vocabulary.js'

	const POS_MAP = {
		noun: '名词 n.',
		verb: '动词 v.',
		adjective: '形容词 adj.',
		adverb: '副词 adv.',
		pronoun: '代词 pron.',
		preposition: '介词 prep.',
		conjunction: '连词 conj.'
	}

	export default {
		data() {
			return {
				vocabularyId: null,
				word: {},
				loading: true,
				loadError: '',
				marking: false
			}
		},
		computed: {
			collocations() {
				const raw = this.word.collocations
				if (!raw) return []
				return String(raw).split(/[\n;；]+/).map(s => s.trim()).filter(Boolean)
			}
		},
		onLoad(options) {
			this.vocabularyId = options && options.vocabularyId
			if (this.vocabularyId) {
				uni.setNavigationBarTitle({ title: '单词详情' })
				this.load()
			} else {
				this.loading = false
				this.loadError = '缺少单词 ID'
			}
		},
		methods: {
			async load() {
				this.loading = true
				this.loadError = ''
				try {
					const res = await getWordDetail(this.vocabularyId)
					this.word = res || {}
				} catch (e) {
					this.word = {}
					this.loadError = (e && e.message) || '无法连接后端服务'
					console.error('[word-detail] 加载失败：', e)
				} finally {
					this.loading = false
				}
			},
			posText(pos) {
				return POS_MAP[pos] || pos || ''
			},
			statusText(status) {
				if (status === 3) return '已认识'
				if (status === 2) return '模糊'
				if (status === 1) return '待复习'
				return '未学习'
			},
			statusClass(status) {
				if (status === 3) return 'known'
				if (status === 2) return 'fuzzy'
				return 'pending'
			},
			formatTime(time) {
				if (!time) return '-'
				return String(time).replace('T', ' ').slice(0, 16)
			},
			async mark(status) {
				if (this.marking || !this.word.vocabularyId) return
				this.marking = true
				try {
					await markWord(this.word.vocabularyId, status)
					await this.load()
					uni.showToast({ title: '已更新', icon: 'success' })
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.marking = false
				}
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

	.state-tip {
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

	.detail-card {
		background: #ffffff;
		border-radius: 24rpx;
		padding: 40rpx 36rpx;
		box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.06);
	}

	.word-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.word-title-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.word {
		font-size: 52rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.word-type {
		font-size: 20rpx;
		border-radius: 16rpx;
		padding: 4rpx 12rpx;
	}

	.word-type.is-new {
		color: #4a7dff;
		background: #eef2ff;
	}

	.word-type.is-learned {
		color: #07c160;
		background: #e8f9f0;
	}

	.pos-tag {
		font-size: 22rpx;
		color: #4a7dff;
		background: #eef2ff;
		border-radius: 20rpx;
		padding: 8rpx 18rpx;
	}

	.phonetic {
		display: block;
		margin-top: 12rpx;
		font-size: 28rpx;
		color: #999999;
	}

	.category-line {
		display: block;
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #aaaaaa;
	}

	.block {
		margin-top: 32rpx;
		padding-top: 28rpx;
		border-top: 2rpx solid #f2f3f5;
	}

	.block-label {
		display: block;
		font-size: 24rpx;
		font-weight: bold;
		color: #333333;
		margin-bottom: 16rpx;
	}

	.meaning, .example, .collocation {
		display: block;
		font-size: 28rpx;
		color: #333333;
		line-height: 1.7;
	}

	.example-cn {
		display: block;
		margin-top: 8rpx;
		font-size: 26rpx;
		color: #888888;
		line-height: 1.6;
	}

	.collocation {
		font-size: 26rpx;
		color: #555555;
		line-height: 1.8;
	}

	.info-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 10rpx 0;
	}

	.info-label {
		font-size: 26rpx;
		color: #888888;
	}

	.info-value {
		font-size: 26rpx;
		color: #333333;
	}

	.memory-tag {
		font-size: 22rpx;
		border-radius: 20rpx;
		padding: 6rpx 18rpx;
	}

	.memory-tag.pending {
		color: #ff9500;
		background: #fff7e6;
	}

	.memory-tag.fuzzy {
		color: #4a7dff;
		background: #eef2ff;
	}

	.memory-tag.known {
		color: #07c160;
		background: #e8f9f0;
	}

	.mark-btns {
		display: flex;
		gap: 16rpx;
	}

	.mark-btn {
		flex: 1;
		height: 80rpx;
		line-height: 80rpx;
		font-size: 26rpx;
		border-radius: 16rpx;
		border: 2rpx solid #eeeeee;
		background: #ffffff;
		color: #666666;
	}

	.mark-btn.unknown { color: #e64340; }
	.mark-btn.fuzzy { color: #ff9500; }
	.mark-btn.known {
		color: #4a7dff;
		border-color: #d6e2ff;
		background: #eef2ff;
	}
</style>
