<template>
	<view class="page">
		<!-- 汇总卡 -->
		<view class="summary-card">
			<text class="summary-knowledge">{{ detail.knowledge || '未命名知识点' }}</text>
			<text class="summary-time">{{ formatTime(detail.createTime) }}</text>
			<view class="summary-stats">
				<view class="summary-item">
					<text class="summary-num">{{ detail.correctCount }}/{{ detail.questionCount }}</text>
					<text class="summary-label">答对</text>
				</view>
				<view class="summary-divider"></view>
				<view class="summary-item">
					<text class="summary-num rate">{{ detail.correctRate }}%</text>
					<text class="summary-label">正确率</text>
				</view>
				<view class="summary-divider"></view>
				<view class="summary-item">
					<text class="summary-num exp">+{{ detail.expGained }}</text>
					<text class="summary-label">经验值</text>
				</view>
			</view>
		</view>

		<!-- 每道题明细 -->
		<view class="section">
			<view class="section-header">
				<text class="section-title">题目明细</text>
			</view>

			<view class="detail-card" v-for="(item, idx) in detail.details" :key="idx">
				<view class="detail-head">
					<view class="detail-head-left">
						<text class="detail-index">第 {{ idx + 1 }} 题</text>
						<text v-if="item.type === '问答题'" class="detail-type">问答题</text>
					</view>
					<text class="detail-result" :class="item.correct ? 'correct' : 'wrong'">
						{{ item.correct ? '回答正确' : '回答错误' }}
					</text>
				</view>
				<text class="detail-question">{{ item.question }}</text>
				<view v-if="item.type === '问答题'" class="essay-detail">
					<view class="answer-block">
						<text class="analysis-label">你的答案</text>
						<text class="answer-text">{{ item.userAnswerText || '未作答' }}</text>
					</view>
					<view v-if="item.referenceAnswer" class="answer-block ref">
						<text class="analysis-label">参考答案</text>
						<text class="answer-text">{{ item.referenceAnswer }}</text>
					</view>
				</view>
				<view class="detail-options" v-else>
					<view
						class="detail-option"
						v-for="(opt, oIdx) in item.options"
						:key="oIdx"
						:class="optionClass(item, oIdx)"
					>
						<text class="detail-letter">{{ letter(oIdx) }}</text>
						<text class="detail-opt-text">{{ opt }}</text>
						<text v-if="oIdx === item.correctAnswer" class="detail-tag correct-tag">正确答案</text>
						<text v-if="oIdx === item.userAnswer && !item.correct" class="detail-tag wrong-tag">你的答案</text>
					</view>
				</view>
				<view class="detail-analysis" v-if="item.analysis">
					<text class="analysis-label">{{ item.type === '问答题' ? 'AI 点评' : 'AI 解析' }}</text>
					<ai-answer :content="item.analysis" />
				</view>
			</view>

			<view class="detail-empty" v-if="!detail.details || detail.details.length === 0">
				<text class="empty-text">暂无题目明细</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { getRecordDetail } from '../../api/challenge.js'
	import AiAnswer from '../../components/ai-answer/ai-answer.vue'

	const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

	export default {
		components: { AiAnswer },
		data() {
			return {
				detail: {},
				loading: false
			}
		},
		onLoad(options) {
			const id = options && options.id
			if (id) {
				this.loadDetail(id)
			}
		},
		methods: {
			letter(idx) {
				return LETTERS[idx] || String(idx)
			},
			async loadDetail(id) {
				this.loading = true
				try {
					this.detail = await getRecordDetail(id) || {}
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.loading = false
				}
			},
			optionClass(item, oIdx) {
				if (oIdx === item.correctAnswer) return 'opt-correct'
				if (oIdx === item.userAnswer && !item.correct) return 'opt-wrong'
				return ''
			},
			formatTime(time) {
				if (!time) return ''
				let d
				// 兼容数组格式 [2026,12,23,17,0,0] 与 ISO 字符串 "2026-12-24T15:31:28"
				if (Array.isArray(time)) {
					d = new Date(time[0], time[1] - 1, time[2], time[3] || 0, time[4] || 0, time[5] || 0)
				} else {
					const m = String(time).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/)
					if (m) {
						d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))
					} else {
						d = new Date(String(time).replace(/-/g, '/'))
					}
				}
				if (isNaN(d.getTime())) return ''
				const pad = (n) => (n < 10 ? '0' + n : n)
				return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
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

	/* 汇总 */
	.summary-card {
		margin: 24rpx 32rpx;
		padding: 32rpx;
		background: #ffffff;
		border-radius: 20rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
	}

	.summary-knowledge {
		display: block;
		font-size: 34rpx;
		font-weight: bold;
		color: #333333;
	}

	.summary-time {
		display: block;
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #999999;
	}

	.summary-stats {
		display: flex;
		align-items: center;
		margin-top: 28rpx;
		padding-top: 24rpx;
		border-top: 1rpx solid #f0f0f0;
	}

	.summary-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.summary-num {
		font-size: 40rpx;
		font-weight: bold;
		color: #333333;
	}

	.summary-num.rate {
		color: #4a7dff;
	}

	.summary-num.exp {
		color: #ff9500;
	}

	.summary-label {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #999999;
	}

	.summary-divider {
		width: 1rpx;
		height: 48rpx;
		background: #eeeeee;
	}

	/* 明细 */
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

	.detail-card {
		background: #ffffff;
		border-radius: 16rpx;
		padding: 28rpx 24rpx;
		margin-bottom: 20rpx;
	}

	.detail-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16rpx;
	}

	.detail-head-left {
		display: flex;
		align-items: center;
	}

	.detail-index {
		font-size: 26rpx;
		font-weight: 500;
		color: #666666;
	}

	.detail-type {
		margin-left: 12rpx;
		padding: 4rpx 14rpx;
		background: #eef2ff;
		color: #4a7dff;
		font-size: 20rpx;
		border-radius: 10rpx;
	}

	.essay-detail {
		display: flex;
		flex-direction: column;
	}

	.answer-block {
		padding: 20rpx;
		margin-bottom: 14rpx;
		background: #f7f8fa;
		border-radius: 12rpx;
	}

	.answer-block.ref {
		background: #f0f7ff;
	}

	.answer-text {
		display: block;
		font-size: 28rpx;
		color: #333333;
		line-height: 1.6;
	}

	.detail-result {
		font-size: 24rpx;
		font-weight: 500;
	}

	.detail-result.correct {
		color: #07c160;
	}

	.detail-result.wrong {
		color: #e64340;
	}

	.detail-question {
		display: block;
		font-size: 30rpx;
		font-weight: 500;
		color: #333333;
		line-height: 1.6;
		margin-bottom: 20rpx;
	}

	.detail-options {
		display: flex;
		flex-direction: column;
	}

	.detail-option {
		display: flex;
		align-items: center;
		padding: 18rpx 20rpx;
		border-radius: 12rpx;
		border: 2rpx solid #eeeeee;
		margin-bottom: 14rpx;
	}

	.detail-option.opt-correct {
		border-color: #07c160;
		background: #e8f8ee;
	}

	.detail-option.opt-wrong {
		border-color: #e64340;
		background: #fdeeee;
	}

	.detail-letter {
		width: 40rpx;
		height: 40rpx;
		line-height: 40rpx;
		text-align: center;
		background: #f2f3f5;
		border-radius: 50%;
		font-size: 24rpx;
		font-weight: bold;
		color: #666666;
		margin-right: 16rpx;
		flex-shrink: 0;
	}

	.detail-option.opt-correct .detail-letter {
		background: #07c160;
		color: #ffffff;
	}

	.detail-option.opt-wrong .detail-letter {
		background: #e64340;
		color: #ffffff;
	}

	.detail-opt-text {
		flex: 1;
		font-size: 28rpx;
		color: #333333;
		line-height: 1.5;
	}

	.detail-tag {
		margin-left: 12rpx;
		padding: 2rpx 12rpx;
		border-radius: 16rpx;
		font-size: 20rpx;
		flex-shrink: 0;
	}

	.correct-tag {
		background: #07c160;
		color: #ffffff;
	}

	.wrong-tag {
		background: #e64340;
		color: #ffffff;
	}

	.detail-analysis {
		margin-top: 20rpx;
		padding: 20rpx;
		background: #f7f8fa;
		border-radius: 12rpx;
	}

	.analysis-label {
		display: block;
		font-size: 22rpx;
		color: #999999;
		margin-bottom: 10rpx;
	}

	.analysis-text {
		font-size: 26rpx;
		color: #333333;
		line-height: 1.6;
	}

	.detail-empty {
		background: #ffffff;
		border-radius: 16rpx;
		padding: 48rpx 24rpx;
		text-align: center;
	}

	.empty-text {
		font-size: 26rpx;
		color: #bbbbbb;
	}
</style>
