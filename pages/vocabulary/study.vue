<template>
	<view class="page">
		<view class="progress-bar">
			<text class="progress-text">{{ finished ? '本组学习完成' : '第 ' + (index + 1) + ' / ' + words.length + ' 个（新词 ' + newCount + ' · 复习 ' + reviewCount + '）' }}</text>
			<text class="category-name">{{ categoryName }}</text>
		</view>

		<view v-if="loading" class="state-tip">正在加载单词...</view>

		<view v-else-if="loadError" class="state-tip">
			<text>加载失败：{{ loadError }}</text>
			<button class="btn-outline" @click="loadWords">重新加载</button>
		</view>

		<view v-else-if="!words.length" class="state-tip">
			<text>当前分类暂无可学单词</text>
			<button class="btn-outline" @click="loadWords">重新加载</button>
		</view>

		<view v-else-if="finished" class="finish-card">
			<text class="finish-title">🎉 本组学习完成</text>
			<text class="finish-sub">已标记 {{ markedCount }} 个单词，接下来用 AI 闯关检验掌握效果</text>
			<button class="btn-primary" @click="goQuiz">开始 AI 闯关测试</button>
			<button class="btn-plain" @click="loadWords">再学一组</button>
		</view>

		<view v-else class="word-card">
			<view class="word-head">
				<view class="word-title-row">
					<text class="word">{{ current.word }}</text>
					<text class="word-type" v-if="current.newWord !== null && current.newWord !== undefined" :class="current.newWord ? 'is-new' : 'is-review'">{{ current.newWord ? '新词' : '复习' }}</text>
				</view>
				<text class="pos-tag">{{ posText(current.partOfSpeech) }}</text>
			</view>
			<text class="phonetic">{{ current.phonetic }}</text>

			<view class="block">
				<text class="block-label">释义</text>
				<text class="meaning">{{ current.meaning }}</text>
			</view>

			<view class="block" v-if="current.exampleSentence">
				<text class="block-label">例句</text>
				<text class="example">{{ current.exampleSentence }}</text>
				<text class="example-cn" v-if="current.exampleTranslation">{{ current.exampleTranslation }}</text>
			</view>

			<view class="block" v-if="collocations.length">
				<text class="block-label">常见搭配</text>
				<text class="collocation" v-for="(c, i) in collocations" :key="i">• {{ c }}</text>
			</view>

			<view class="memory-row">
				<text class="memory-label">记忆状态</text>
				<text class="memory-tag" :class="statusClass(current.status)">{{ statusText(current.status) }}</text>
			</view>

			<view class="mark-btns">
				<button class="mark-btn unknown" @click="mark(1)">不认识</button>
				<button class="mark-btn fuzzy" @click="mark(2)">模糊</button>
				<button class="mark-btn known" @click="mark(3)">认识</button>
			</view>
		</view>

		<button v-if="words.length && !finished" class="btn-quiz" @click="goQuiz">直接 AI 闯关测试</button>
	</view>
</template>

<script>
	import { getStudyWords, markWord } from '../../api/vocabulary.js'

	const CATEGORY_NAMES = {
		high_frequency: '高频核心词',
		academic: '学术词汇',
		listening: '听力场景词',
		wrong_words: '我的错词本'
	}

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
				categoryCode: 'high_frequency',
				mode: 'daily',
				words: [],
				index: 0,
				loading: true,
				loadError: '',
				finished: false,
				markedCount: 0,
				marking: false
			}
		},
		computed: {
			newCount() {
				return this.words.filter(w => w.newWord === true).length
			},
			reviewCount() {
				return this.words.filter(w => w.newWord === false).length
			},
			current() {
				return this.words[this.index] || {}
			},
			categoryName() {
				return CATEGORY_NAMES[this.categoryCode] || '词汇学习'
			},
			collocations() {
				const raw = this.current.collocations
				if (!raw) return []
				return String(raw).split(/[\n;；]+/).map(s => s.trim()).filter(Boolean)
			}
		},
		onLoad(options) {
			if (options && options.categoryCode) this.categoryCode = options.categoryCode
			if (options && options.mode) this.mode = options.mode
			uni.setNavigationBarTitle({ title: this.categoryName })
			this.loadWords()
		},
		methods: {
			async loadWords() {
				this.loading = true
				this.loadError = ''
				this.finished = false
				this.index = 0
				this.markedCount = 0
				try {
					const res = await getStudyWords(this.categoryCode, this.mode, 20)
					this.words = res || []
				} catch (e) {
					this.words = []
					const code = e && e.code
					this.loadError = code === 401
						? '登录已过期，请重新登录'
						: ((e && e.message) || '无法连接后端服务，请检查网络与地址配置')
					console.error('[study] 加载单词失败：', e)
				} finally {
					this.loading = false
				}
			},
			posText(pos) {
				return POS_MAP[pos] || pos || ''
			},
			statusText(status) {
				if (status === 1 || status === 0) return '待复习'
				if (status === 2) return '模糊'
				if (status === 3) return '已认识'
				return '待学习'
			},
			statusClass(status) {
				if (status === 3) return 'known'
				if (status === 2) return 'fuzzy'
				return 'pending'
			},
			async mark(status) {
				if (this.marking) return
				this.marking = true
				try {
					await markWord(this.current.vocabularyId, status)
					this.markedCount++
					this.$set(this.words, this.index, Object.assign({}, this.current, { status }))
					if (this.index + 1 >= this.words.length) {
						this.finished = true
					} else {
						this.index++
					}
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.marking = false
				}
			},
			goQuiz() {
				uni.navigateTo({ url: '/pages/vocabulary/quiz?categoryCode=' + this.categoryCode })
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

	.progress-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 24rpx;
	}

	.progress-text {
		font-size: 26rpx;
		color: #666666;
	}

	.category-name {
		font-size: 24rpx;
		color: #4a7dff;
	}

	.state-tip {
		margin-top: 120rpx;
		text-align: center;
		font-size: 28rpx;
		color: #999999;
	}

	.word-card {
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

	.word-type {
		font-size: 20rpx;
		border-radius: 16rpx;
		padding: 4rpx 12rpx;
	}

	.word-type.is-new {
		color: #4a7dff;
		background: #eef2ff;
	}

	.word-type.is-review {
		color: #e07b39;
		background: #fff3e8;
	}

	.word {
		font-size: 52rpx;
		font-weight: bold;
		color: #4a7dff;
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

	.block {
		margin-top: 36rpx;
		padding-top: 28rpx;
		border-top: 2rpx solid #f2f3f5;
	}

	.block-label {
		display: block;
		font-size: 24rpx;
		font-weight: bold;
		color: #333333;
		margin-bottom: 14rpx;
	}

	.meaning {
		display: block;
		font-size: 30rpx;
		color: #333333;
		line-height: 1.6;
	}

	.example {
		display: block;
		font-size: 28rpx;
		color: #333333;
		line-height: 1.6;
	}

	.example-cn {
		display: block;
		margin-top: 8rpx;
		font-size: 26rpx;
		color: #888888;
		line-height: 1.6;
	}

	.collocation {
		display: block;
		font-size: 26rpx;
		color: #555555;
		line-height: 1.8;
	}

	.memory-row {
		margin-top: 40rpx;
		padding-top: 28rpx;
		border-top: 2rpx solid #f2f3f5;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.memory-label {
		font-size: 24rpx;
		color: #999999;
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
		margin-top: 32rpx;
		display: flex;
		gap: 16rpx;
	}

	.mark-btn {
		flex: 1;
		height: 88rpx;
		line-height: 88rpx;
		font-size: 28rpx;
		border-radius: 16rpx;
		border: 2rpx solid #eeeeee;
		background: #ffffff;
		color: #666666;
	}

	.mark-btn.unknown {
		color: #e64340;
	}

	.mark-btn.fuzzy {
		color: #ff9500;
	}

	.mark-btn.known {
		color: #4a7dff;
		border-color: #d6e2ff;
		background: #eef2ff;
	}

	.btn-quiz {
		margin-top: 28rpx;
		height: 88rpx;
		line-height: 88rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 30rpx;
		border-radius: 44rpx;
	}

	.finish-card {
		margin-top: 60rpx;
		background: #ffffff;
		border-radius: 24rpx;
		padding: 48rpx 32rpx;
		text-align: center;
	}

	.finish-title {
		display: block;
		font-size: 38rpx;
		font-weight: bold;
		color: #333333;
	}

	.finish-sub {
		display: block;
		margin: 20rpx 0 40rpx;
		font-size: 26rpx;
		color: #999999;
		line-height: 1.6;
	}

	.btn-primary {
		height: 88rpx;
		line-height: 88rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 30rpx;
		border-radius: 44rpx;
	}

	.btn-plain {
		margin-top: 24rpx;
		height: 84rpx;
		line-height: 84rpx;
		background: #ffffff;
		color: #666666;
		font-size: 28rpx;
		border-radius: 42rpx;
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
</style>
