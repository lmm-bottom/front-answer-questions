<template>
	<view class="page">
		<!-- 阶段1：知识点输入 -->
		<view v-if="stage === 'input'" class="input-stage">
			<view class="input-card">
				<text class="input-title">{{ knowledgeDocumentId ? '知识库资料出题' : '输入知识点' }}</text>
				<text class="input-sub">{{ knowledgeDocumentId ? 'AI 将基于你上传的私有文档出题（含问答题）' : 'AI 帮你出题闯关' }}</text>
				<input
					class="keyword-input"
					v-model="knowledge"
					type="text"
					placeholder="例：初中物理-力学"
					placeholder-class="placeholder"
					confirm-type="done"
					@input="onKnowledgeInput"
					@confirm="startGenerate"
				/>
				<view class="count-row">
					<text class="count-label">题目数量</text>
					<view class="count-tags">
						<view
							class="count-tag"
							v-for="n in [3, 5, 10]"
							:key="n"
							:class="{ active: count === n }"
							@click="count = n"
						>
							{{ n }} 题
						</view>
					</view>
				</view>
				<button class="btn-primary" :loading="loading" :disabled="loading" @click="startGenerate">
					开始闯关
				</button>
			</view>
		</view>

		<!-- 阶段2：答题中 -->
		<view v-else-if="stage === 'answering'" class="answer-stage">
			<!-- 进度 -->
			<view class="progress-header">
				<text class="progress-text">第 {{ currentIndex + 1 }} 题 / 共 {{ questions.length }} 题</text>
				<view class="progress-track">
					<view class="progress-fill" :style="{ width: progressPercent + '%' }"></view>
				</view>
			</view>

			<!-- 题目 -->
			<view class="question-card">
				<text v-if="isEssay(currentQuestion)" class="question-tag">问答题</text>
				<text class="question-text">{{ currentQuestion.question }}</text>
				<view v-if="!isEssay(currentQuestion)" class="options">
					<view
						class="option"
						v-for="(opt, idx) in currentQuestion.options"
						:key="idx"
						:class="optionClass(idx)"
						@click="selectOption(idx)"
					>
						<text class="option-letter">{{ letter(idx) }}</text>
						<text class="option-text">{{ opt }}</text>
					</view>
				</view>
				<view v-else class="essay-wrap">
					<textarea
						class="essay-input"
						v-model="essayAnswer"
						:disabled="submitted"
						placeholder="请输入你的回答..."
						placeholder-class="placeholder"
						maxlength="1000"
						auto-height
					></textarea>
					<text class="essay-count">{{ (essayAnswer || '').length }}/1000</text>
				</view>
			</view>

			<!-- 反馈（提交后回顾模式） -->
			<view v-if="submitted" class="feedback-card">
				<view class="feedback-head" :class="currentResult.correct ? 'correct' : 'wrong'">
					<uni-icons :type="currentResult.correct ? 'checkmarkempty' : 'closeempty'" size="28" :color="currentResult.correct ? '#07c160' : '#e64340'"></uni-icons>
					<text class="feedback-title">{{ currentResult.correct ? '回答正确！' : '回答错误' }}</text>
					<text v-if="currentResult.correct" class="feedback-exp">+{{ currentResult.expGained }} 经验值</text>
				</view>
				<view v-if="isEssay(currentQuestion) && currentResult.referenceAnswer" class="reference-card">
					<text class="analysis-label">参考答案</text>
					<text class="reference-text">{{ currentResult.referenceAnswer }}</text>
				</view>
				<view class="analysis">
					<text class="analysis-label">{{ isEssay(currentQuestion) ? 'AI 点评' : 'AI 解析' }}</text>
					<ai-answer :content="currentResult.analysis" />
				</view>
				<view v-if="!isEssay(currentQuestion)" class="collect-row">
					<view class="collect-btn" :class="{ collected: collected }" @click="toggleCollect">
						<uni-icons :type="collected ? 'star-filled' : 'star'" size="22" :color="collected ? '#ff9500' : '#999999'"></uni-icons>
						<text class="collect-text">{{ collected ? '已收藏' : '收藏到错题本' }}</text>
					</view>
				</view>
			</view>

			<!-- 上一题 / 下一题 -->
			<view class="nav-btns">
				<button
					class="btn-nav btn-prev"
					:disabled="currentIndex === 0"
					@click="prevQuestion"
				>
					上一题
				</button>
				<button
					class="btn-nav btn-next"
					:class="{ 'btn-submit': !submitted && isLast }"
					:disabled="!submitted && isLast && !allAnswered"
					:loading="submitting"
					@click="onNextClick"
				>
					{{ nextBtnText }}
				</button>
			</view>
		</view>

		<!-- 阶段3：结算 -->
		<view v-else-if="stage === 'result'" class="result-stage">
			<view class="result-card">
				<text class="result-title">{{ passed ? '🎉 闯关成功！' : '💪 继续加油！' }}</text>
				<text class="result-sub">{{ passed ? '恭喜你掌握了这个知识点' : '答对率偏低，建议回顾后再挑战一次' }}</text>
				<view class="result-stats">
					<view class="result-item">
						<text class="result-num">{{ correctCount }}</text>
						<text class="result-label">答对</text>
					</view>
					<view class="result-item">
						<text class="result-num">{{ correctRate }}%</text>
						<text class="result-label">正确率</text>
					</view>
					<view class="result-item">
						<text class="result-num">+{{ totalExpGained }}</text>
						<text class="result-label">经验值</text>
					</view>
				</view>
				<button class="btn-primary" @click="goReport">查看报告</button>
				<button class="btn-plain" @click="restart">再来一组</button>
				<button class="btn-plain" @click="goHome">返回首页</button>
			</view>
		</view>
	</view>
</template>

<script>
	import { generateQuestions, submitAll, saveRecord } from '../../api/challenge.js'
	import { collect } from '../../api/wrongBook.js'
	import AiAnswer from '../../components/ai-answer/ai-answer.vue'

	const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

	export default {
		components: { AiAnswer },
		data() {
			return {
				stage: 'input', // input | answering | result
				knowledge: '',
				knowledgeDocumentId: null,
				count: 5,
				loading: false,

				sessionId: '',
				questions: [],
				currentIndex: 0,
				answers: [], // 每题用户选择的答案索引（null 表示未作答 / 问答题）
				textAnswers: [], // 问答题的文本作答（与题目顺序一致）
				submitted: false,
				submitting: false,
				results: [], // 提交后每题判题结果 { correct, correctAnswer, analysis, expGained }
				correctCount: 0,
				totalExpGained: 0,
				lastRecordId: null,
				collected: false
			}
		},
		computed: {
			currentQuestion() {
				return this.questions[this.currentIndex] || {}
			},
			// 当前题用户选的答案
			selectedAnswer() {
				return this.answers[this.currentIndex] ?? null
			},
			// 当前问答题的文本答案
			essayAnswer: {
				get() {
					return this.textAnswers[this.currentIndex] || ''
				},
				set(val) {
					this.$set(this.textAnswers, this.currentIndex, val)
				}
			},
			// 当前题判题结果（提交后）
			currentResult() {
				return this.results[this.currentIndex] || {}
			},
			progressPercent() {
				if (!this.questions.length) return 0
				return Math.floor((this.answeredCount / this.questions.length) * 100)
			},
			// 是否已作答：选择题需选一项，问答题需填写文字
			answeredCount() {
				return this.questions.filter((q, i) => this.isEssay(q)
					? !!(this.textAnswers[i] || '').trim()
					: (this.answers[i] !== null && this.answers[i] !== undefined)).length
			},
			// 是否全部题目都已作答
			allAnswered() {
				return this.answeredCount === this.questions.length
			},
			correctRate() {
				if (!this.questions.length) return 0
				return Math.floor((this.correctCount / this.questions.length) * 100)
			},
			isLast() {
				return this.currentIndex + 1 >= this.questions.length
			},
			// 正确率 >= 60% 视为闯关成功
			passed() {
				return this.correctRate >= 60
			},
			// 右侧按钮文字
			nextBtnText() {
				if (!this.submitted) {
					return this.isLast ? '提交答案' : '下一题'
				}
				return this.isLast ? '查看结算' : '下一题 →'
			}
		},
		onShow() {
			// 接收首页传来的知识点：tab 页只会触发 onShow 不会重建，
			// 无论上次停留在答题/结算哪个阶段，都先重置再自动出题
			const pending = uni.getStorageSync('pendingKnowledge')
			const pendingDoc = uni.getStorageSync('pendingKnowledgeDoc')
			if (pendingDoc) {
				uni.removeStorageSync('pendingKnowledgeDoc')
				this.restart()
				this.knowledgeDocumentId = pendingDoc.id
				this.knowledge = pendingDoc.fileName
				this.startGenerate()
			} else if (pending) {
				uni.removeStorageSync('pendingKnowledge')
				this.restart()
				this.knowledgeDocumentId = null
				this.knowledge = pending
				this.startGenerate()
			}
		},
		methods: {
			letter(idx) {
				return LETTERS[idx] || String(idx)
			},

			isEssay(q) {
				return !!(q && q.type === '问答题')
			},

			onKnowledgeInput() {
				// 手动修改输入框则视为切换为普通知识点出题
				this.knowledgeDocumentId = null
			},

			async startGenerate() {
				if (!this.knowledgeDocumentId && !this.knowledge.trim()) {
					uni.showToast({ title: '请输入知识点', icon: 'none' })
					return
				}
				this.loading = true
				try {
					const payload = this.knowledgeDocumentId
						? { knowledgeDocumentId: this.knowledgeDocumentId, count: this.count }
						: { knowledge: this.knowledge.trim(), count: this.count }
					const res = await generateQuestions(payload)
					this.sessionId = res.sessionId
					this.questions = res.questions
					this.currentIndex = 0
					this.answers = res.questions.map(() => null)
					this.textAnswers = res.questions.map(() => '')
					this.results = []
					this.submitted = false
					this.correctCount = 0
					this.totalExpGained = 0
					this.collected = false
					this.stage = 'answering'
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.loading = false
				}
			},

			selectOption(idx) {
				if (this.submitted) return
				// 记录当前题的答案
				this.$set(this.answers, this.currentIndex, idx)
			},

			optionClass(idx) {
				if (!this.submitted) {
					return this.selectedAnswer === idx ? 'selected' : ''
				}
				// 提交后：正确答案用蓝色边框高亮，答错的选项用红色标注
				const r = this.currentResult
				const correctAnswer = r.correctAnswer
				if (idx === correctAnswer) return 'correct-opt'
				if (idx === this.selectedAnswer && !r.correct) return 'wrong-opt'
				return ''
			},

			// 提交全部答案
			async submit() {
				if (!this.allAnswered) {
					uni.showToast({ title: '还有题目未作答', icon: 'none' })
					return
				}
				this.submitting = true
				try {
					const res = await submitAll({
						sessionId: this.sessionId,
						answers: this.answers,
						textAnswers: this.textAnswers
					})
					this.results = res.items || []
					this.correctCount = res.correctCount || 0
					this.totalExpGained = res.totalExpGained || 0
					this.submitted = true
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.submitting = false
				}
			},

			nextQuestion() {
				if (this.currentIndex + 1 < this.questions.length) {
					this.currentIndex++
					this.collected = false
				} else if (this.submitted) {
					this.finishChallenge()
				}
			},

			// 右侧按钮点击：未提交时最后一题=提交，其余=切下一题；已提交=切题/进结算
			onNextClick() {
				if (!this.submitted) {
					if (this.isLast) {
						this.submit()
					} else {
						this.nextQuestion()
					}
					return
				}
				// 已提交：切下一题或进入结算
				if (this.isLast) {
					this.finishChallenge()
				} else {
					this.nextQuestion()
				}
			},

			prevQuestion() {
				if (this.currentIndex > 0) {
					this.currentIndex--
					this.collected = false
				}
			},

			// 收藏/取消收藏当前题到错题本（仅提交判题后可用，answer 取后端返回的正确选项索引）
			async toggleCollect() {
				if (this.collected) {
					uni.showToast({ title: '已收藏过啦', icon: 'none' })
					return
				}
				const correctAnswer = this.currentResult.correctAnswer
				if (correctAnswer === null || correctAnswer === undefined) {
					uni.showToast({ title: '请先提交答案，再收藏到错题本', icon: 'none' })
					return
				}
				try {
					await collect({
						knowledge: this.knowledge,
						question: this.currentQuestion.question,
						options: this.currentQuestion.options || [],
						answer: Number(correctAnswer),
						analysis: this.currentResult.analysis
					})
					this.collected = true
					uni.showToast({ title: '已加入错题本', icon: 'success' })
				} catch (e) {
					// 错误提示已在 request 封装里处理
				}
			},

			// 进入结算：切换阶段并保存报告
			async finishChallenge() {
				this.stage = 'result'
				try {
					const res = await saveRecord({
						sessionId: this.sessionId,
						knowledge: this.knowledge,
						questionCount: this.questions.length,
						correctCount: this.correctCount
					})
					this.lastRecordId = res && res.id
				} catch (e) {
					// 保存失败不阻断结算展示，报告仍可在「我的」页查看历史
				}
			},

			goReport() {
				uni.navigateTo({ url: '/pages/report/report' })
			},

			restart() {
				this.stage = 'input'
				// 保留 this.knowledge，输入框回显上次输入的知识点，方便直接再来一组
				this.questions = []
				this.sessionId = ''
				this.currentIndex = 0
				this.answers = []
				this.textAnswers = []
				this.results = []
				this.submitted = false
				this.correctCount = 0
				this.totalExpGained = 0
				this.collected = false
			},

			goHome() {
				uni.switchTab({ url: '/pages/index/index' })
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

	/* 输入阶段 */
	.input-card {
		background: #ffffff;
		border-radius: 24rpx;
		padding: 48rpx 40rpx;
		box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.06);
		margin-top: 80rpx;
	}

	.input-title {
		display: block;
		font-size: 40rpx;
		font-weight: bold;
		color: #333333;
	}

	.input-sub {
		display: block;
		margin-top: 12rpx;
		font-size: 26rpx;
		color: #999999;
	}

	.keyword-input {
		margin-top: 32rpx;
		height: 92rpx;
		background: #f7f8fa;
		border-radius: 16rpx;
		padding: 0 24rpx;
		font-size: 28rpx;
		color: #333333;
	}

	.placeholder {
		color: #bbbbbb;
	}

	.count-row {
		margin-top: 28rpx;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.count-label {
		font-size: 28rpx;
		color: #666666;
	}

	.count-tags {
		display: flex;
	}

	.count-tag {
		padding: 8rpx 24rpx;
		margin-left: 16rpx;
		background: #f2f3f5;
		border-radius: 28rpx;
		font-size: 24rpx;
		color: #666666;
	}

	.count-tag.active {
		background: #eef2ff;
		color: #4a7dff;
		font-weight: 500;
	}

	/* 答题阶段 */
	.progress-header {
		margin-bottom: 24rpx;
	}

	.progress-text {
		font-size: 26rpx;
		color: #666666;
	}

	.progress-track {
		margin-top: 16rpx;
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

	.options {
		display: flex;
		flex-direction: column;
	}

	.option {
		display: flex;
		align-items: center;
		padding: 24rpx;
		border-radius: 16rpx;
		border: 2rpx solid #eeeeee;
		margin-bottom: 20rpx;
		transition: all 0.2s;
	}

	.option.selected {
		border-color: #4a7dff;
		background: #eef2ff;
	}

	.option.correct-opt {
		border-color: #4a7dff;
		background: #eef2ff;
	}

	.option.wrong-opt {
		border-color: #e64340;
		background: #fdeeee;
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

	.option.correct-opt .option-letter {
		background: #4a7dff;
		color: #ffffff;
	}

	.option.wrong-opt .option-letter {
		background: #e64340;
		color: #ffffff;
	}

	.option-text {
		font-size: 28rpx;
		color: #333333;
		line-height: 1.5;
	}

	.question-tag {
		display: inline-block;
		margin-bottom: 16rpx;
		padding: 6rpx 18rpx;
		background: #eef2ff;
		color: #4a7dff;
		font-size: 22rpx;
		border-radius: 12rpx;
	}

	.essay-input {
		width: 100%;
		min-height: 240rpx;
		padding: 24rpx;
		box-sizing: border-box;
		background: #f7f8fa;
		border: 2rpx solid #eeeeee;
		border-radius: 16rpx;
		font-size: 28rpx;
		color: #333333;
		line-height: 1.6;
	}

	.essay-count {
		display: block;
		text-align: right;
		margin-top: 10rpx;
		font-size: 22rpx;
		color: #bbbbbb;
	}

	.reference-card {
		margin-top: 24rpx;
		padding: 24rpx;
		background: #f0f7ff;
		border-radius: 16rpx;
	}

	.reference-text {
		display: block;
		font-size: 28rpx;
		color: #333333;
		line-height: 1.6;
	}

	.nav-btns {
		margin-top: 32rpx;
		display: flex;
		gap: 24rpx;
	}

	.btn-nav {
		flex: 1;
		height: 92rpx;
		line-height: 92rpx;
		font-size: 30rpx;
		font-weight: 500;
		border-radius: 46rpx;
	}

	.btn-prev {
		background: #ffffff;
		color: #4a7dff;
		border: 2rpx solid #4a7dff;
		box-sizing: border-box;
	}

	.btn-prev[disabled] {
		color: #c0c4cc;
		border-color: #e5e5e5;
		background: #f7f8fa;
	}

	.btn-next {
		background: #4a7dff;
		color: #ffffff;
		box-shadow: 0 8rpx 20rpx rgba(74, 125, 255, 0.35);
	}

	.btn-next[disabled] {
		background: #c0c4cc;
		color: #ffffff;
		box-shadow: none;
	}

	/* 反馈 */
	.feedback-card {
		margin-top: 32rpx;
		background: #ffffff;
		border-radius: 24rpx;
		padding: 32rpx;
		box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.06);
	}

	.feedback-head {
		display: flex;
		align-items: center;
	}

	.feedback-title {
		margin-left: 12rpx;
		font-size: 32rpx;
		font-weight: bold;
	}

	.feedback-head.correct .feedback-title {
		color: #07c160;
	}

	.feedback-head.wrong .feedback-title {
		color: #e64340;
	}

	.feedback-exp {
		margin-left: auto;
		font-size: 28rpx;
		font-weight: bold;
		color: #ff9500;
	}

	.analysis {
		margin-top: 24rpx;
		padding: 24rpx;
		background: #f7f8fa;
		border-radius: 16rpx;
	}

	.analysis-label {
		display: block;
		font-size: 24rpx;
		color: #999999;
		margin-bottom: 12rpx;
	}

	.analysis-text {
		font-size: 28rpx;
		color: #333333;
		line-height: 1.6;
	}

	.collect-row {
		margin-top: 24rpx;
		display: flex;
		justify-content: flex-end;
	}

	.collect-btn {
		display: flex;
		align-items: center;
		padding: 12rpx 24rpx;
		border-radius: 28rpx;
		border: 2rpx solid #eeeeee;
		background: #ffffff;
	}

	.collect-btn.collected {
		border-color: #ffd591;
		background: #fff7e6;
	}

	.collect-text {
		margin-left: 8rpx;
		font-size: 24rpx;
		color: #999999;
	}

	.collect-btn.collected .collect-text {
		color: #ff9500;
	}

	/* 结算 */
	.result-card {
		margin-top: 120rpx;
		background: #ffffff;
		border-radius: 24rpx;
		padding: 48rpx 32rpx;
		box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.06);
		text-align: center;
	}

	.result-title {
		font-size: 40rpx;
		font-weight: bold;
		color: #333333;
	}

	.result-sub {
		display: block;
		margin-top: 12rpx;
		font-size: 26rpx;
		color: #999999;
	}

	.result-stats {
		display: flex;
		margin: 48rpx 0;
	}

	.result-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.result-num {
		font-size: 48rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.result-label {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #999999;
	}

	.btn-primary {
		height: 92rpx;
		line-height: 92rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 32rpx;
		font-weight: 500;
		border-radius: 46rpx;
		letter-spacing: 4rpx;
		box-shadow: 0 8rpx 20rpx rgba(74, 125, 255, 0.35);
	}

	.btn-plain {
		margin-top: 24rpx;
		height: 88rpx;
		line-height: 88rpx;
		background: #ffffff;
		color: #666666;
		font-size: 30rpx;
		border-radius: 44rpx;
	}
</style>
