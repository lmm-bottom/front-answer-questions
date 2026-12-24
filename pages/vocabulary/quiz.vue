<template>
	<view class="page">
		<view v-if="loading" class="state-tip">AI 正在生成闯关题目...</view>

		<view v-else-if="finished" class="result-card">
			<text class="result-title">🎉 闯关完成</text>
			<text class="result-score">{{ result.score || 0 }} 分</text>
			<view class="result-stats">
				<view class="stat">
					<text class="stat-num">{{ result.correctCount || 0 }}/{{ result.total || questions.length }}</text>
					<text class="stat-label">答对</text>
				</view>
				<view class="stat">
					<text class="stat-num">{{ result.maxCombo || 0 }}</text>
					<text class="stat-label">最高连击</text>
				</view>
			</view>
			<view v-if="result.wrongWords && result.wrongWords.length" class="wrong-box">
				<text class="wrong-title">本次答错（已加入错词本）</text>
				<text class="wrong-word" v-for="(w, i) in result.wrongWords" :key="i">{{ w }}</text>
			</view>
			<text v-else class="perfect-tip">全对！太棒了</text>
			<button class="btn-primary" @click="goWrong">去错词本复习</button>
			<button class="btn-plain" @click="goMastery">查看掌握情况</button>
			<button class="btn-plain" @click="generate">再来一组</button>
		</view>

		<view v-else-if="questions.length" class="quiz-body">
			<view class="progress-bar">
				<text class="progress-text">第 {{ index + 1 }} 题 / 共 {{ questions.length }} 题</text>
				<text class="type-tag">{{ current.type }}</text>
			</view>
			<view class="progress-track">
				<view class="progress-fill" :style="{ width: progressPercent + '%' }"></view>
			</view>

			<view class="question-card">
				<text class="question-text">{{ current.question }}</text>
				<view
					class="option"
					v-for="(opt, idx) in current.options"
					:key="idx"
					:class="{ selected: answers[index] === idx }"
					@click="selectOption(idx)"
				>
					<text class="option-letter">{{ letter(idx) }}</text>
					<text class="option-text">{{ opt }}</text>
				</view>
			</view>

			<button
				class="btn-primary next-btn"
				:disabled="answers[index] === null || answers[index] === undefined || submitting"
				:loading="submitting"
				@click="onNext"
			>
				{{ isLast ? '提交答案' : '下一题' }}
			</button>
		</view>

		<view v-else class="state-tip">
			<text>暂时无法生成题目</text>
			<button class="btn-outline" @click="generate">重新生成</button>
		</view>
	</view>
</template>

<script>
	import { generateVocabularyQuiz, submitVocabularyQuiz } from '../../api/vocabulary.js'

	const LETTERS = ['A', 'B', 'C', 'D']

	export default {
		data() {
			return {
				categoryCode: 'high_frequency',
				sessionId: '',
				questions: [],
				answers: [],
				index: 0,
				loading: true,
				submitting: false,
				finished: false,
				result: {}
			}
		},
		computed: {
			current() {
				return this.questions[this.index] || {}
			},
			isLast() {
				return this.index + 1 >= this.questions.length
			},
			progressPercent() {
				return this.questions.length ? Math.floor((this.index + 1) * 100 / this.questions.length) : 0
			}
		},
		onLoad(options) {
			if (options && options.categoryCode) this.categoryCode = options.categoryCode
			this.generate()
		},
		methods: {
			letter(idx) {
				return LETTERS[idx] || String(idx)
			},
			async generate() {
				this.loading = true
				this.finished = false
				this.result = {}
				this.index = 0
				try {
					const res = await generateVocabularyQuiz(this.categoryCode, 10)
					this.sessionId = res.sessionId
					this.questions = res.questions || []
					this.answers = this.questions.map(() => null)
				} catch (e) {
					this.questions = []
				} finally {
					this.loading = false
				}
			},
			selectOption(idx) {
				this.$set(this.answers, this.index, idx)
			},
			async onNext() {
				if (this.answers[this.index] === null || this.answers[this.index] === undefined) return
				if (!this.isLast) {
					this.index++
					return
				}
				this.submitting = true
				try {
					const res = await submitVocabularyQuiz(this.sessionId, this.answers)
					this.result = res || {}
					this.finished = true
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.submitting = false
				}
			},
			goWrong() {
				uni.navigateTo({ url: '/pages/vocabulary/wrong' })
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

	.state-tip {
		margin-top: 160rpx;
		text-align: center;
		font-size: 28rpx;
		color: #999999;
	}

	.progress-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.progress-text {
		font-size: 26rpx;
		color: #666666;
	}

	.type-tag {
		font-size: 22rpx;
		color: #4a7dff;
		background: #eef2ff;
		border-radius: 20rpx;
		padding: 6rpx 18rpx;
	}

	.progress-track {
		margin: 16rpx 0 32rpx;
		height: 12rpx;
		background: #e5e5e5;
		border-radius: 6rpx;
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		background: #4a7dff;
		border-radius: 6rpx;
		transition: width 0.3s;
	}

	.question-card {
		background: #ffffff;
		border-radius: 24rpx;
		padding: 40rpx 32rpx;
		box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.06);
	}

	.question-text {
		display: block;
		font-size: 32rpx;
		font-weight: 500;
		color: #333333;
		line-height: 1.6;
		margin-bottom: 32rpx;
	}

	.option {
		display: flex;
		align-items: center;
		padding: 24rpx;
		border-radius: 16rpx;
		border: 2rpx solid #eeeeee;
		margin-bottom: 20rpx;
	}

	.option.selected {
		border-color: #4a7dff;
		background: #eef2ff;
	}

	.option-letter {
		width: 48rpx;
		height: 48rpx;
		line-height: 48rpx;
		text-align: center;
		background: #f2f3f5;
		border-radius: 50%;
		font-size: 26rpx;
		font-weight: bold;
		color: #666666;
		margin-right: 20rpx;
		flex-shrink: 0;
	}

	.option.selected .option-letter {
		background: #4a7dff;
		color: #ffffff;
	}

	.option-text {
		font-size: 28rpx;
		color: #333333;
		line-height: 1.5;
	}

	.btn-primary {
		margin-top: 32rpx;
		height: 92rpx;
		line-height: 92rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 30rpx;
		border-radius: 46rpx;
	}

	.btn-primary[disabled] {
		background: #c0c4cc;
	}

	.result-card {
		margin-top: 60rpx;
		background: #ffffff;
		border-radius: 24rpx;
		padding: 48rpx 32rpx;
		text-align: center;
	}

	.result-title {
		display: block;
		font-size: 40rpx;
		font-weight: bold;
		color: #333333;
	}

	.result-score {
		display: block;
		margin-top: 24rpx;
		font-size: 72rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.result-stats {
		display: flex;
		margin: 32rpx 0;
	}

	.stat {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.stat-num {
		font-size: 40rpx;
		font-weight: bold;
		color: #333333;
	}

	.stat-label {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #999999;
	}

	.wrong-box {
		background: #fff7e6;
		border-radius: 16rpx;
		padding: 24rpx;
		text-align: left;
		margin-bottom: 24rpx;
	}

	.wrong-title {
		display: block;
		font-size: 24rpx;
		color: #ff9500;
		margin-bottom: 12rpx;
	}

	.wrong-word {
		display: inline-block;
		font-size: 26rpx;
		color: #333333;
		background: #ffffff;
		border-radius: 12rpx;
		padding: 6rpx 16rpx;
		margin: 6rpx 8rpx 0 0;
	}

	.perfect-tip {
		display: block;
		font-size: 28rpx;
		color: #07c160;
		margin-bottom: 24rpx;
	}

	.btn-plain {
		margin-top: 24rpx;
		height: 84rpx;
		line-height: 84rpx;
		background: #ffffff;
		color: #666666;
		font-size: 28rpx;
		border-radius: 42rpx;
		border: 2rpx solid #eeeeee;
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
