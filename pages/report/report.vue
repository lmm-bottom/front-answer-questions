<template>
	<view class="page">
		<!-- 汇总统计 -->
		<view class="summary-card">
			<view class="summary-item">
				<text class="summary-num">{{ totalCount }}</text>
				<text class="summary-label">累计闯关</text>
			</view>
			<view class="summary-divider"></view>
			<view class="summary-item">
				<text class="summary-num">{{ totalQuestion }}</text>
				<text class="summary-label">累计答题</text>
			</view>
			<view class="summary-divider"></view>
			<view class="summary-item">
				<text class="summary-num">{{ avgRate }}%</text>
				<text class="summary-label">平均正确率</text>
			</view>
		</view>

		<!-- 报告列表 -->
		<view class="section">
			<view class="section-header">
				<text class="section-title">答题报告</text>
			</view>

			<view class="report-card" v-for="item in records" :key="item.id" @click="goDetail(item)">
				<view class="report-head">
					<text class="report-knowledge">{{ item.knowledge || '未命名知识点' }}</text>
					<text class="report-time">{{ formatTime(item.createTime) }}</text>
				</view>
				<view class="report-body">
					<view class="report-stat">
						<text class="report-stat-num">{{ item.correctCount }}/{{ item.questionCount }}</text>
						<text class="report-stat-label">答对</text>
					</view>
					<view class="report-stat">
						<text class="report-stat-num rate">{{ item.correctRate }}%</text>
						<text class="report-stat-label">正确率</text>
					</view>
					<view class="report-stat">
						<text class="report-stat-num exp">+{{ item.expGained }}</text>
						<text class="report-stat-label">经验值</text>
					</view>
				</view>
			</view>

			<view class="report-empty" v-if="records.length === 0">
				<text class="empty-text">暂无答题报告，去闯关吧～</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { listRecords } from '../../api/challenge.js'

	export default {
		data() {
			return {
				records: [],
				loading: false
			}
		},
		computed: {
			totalCount() {
				return this.records.length
			},
			totalQuestion() {
				return this.records.reduce((sum, r) => sum + (r.questionCount || 0), 0)
			},
			avgRate() {
				if (!this.records.length) return 0
				const sum = this.records.reduce((s, r) => s + (r.correctRate || 0), 0)
				return Math.floor(sum / this.records.length)
			}
		},
		onLoad() {
			this.loadRecords()
		},
		methods: {
			async loadRecords() {
				this.loading = true
				try {
					this.records = await listRecords() || []
				} catch (e) {
					// 错误提示已在 request 封装里处理
				} finally {
					this.loading = false
				}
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
			},
			goDetail(item) {
				if (!item || !item.id) return
				uni.navigateTo({ url: '/pages/report/detail?id=' + item.id })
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
		display: flex;
		align-items: center;
		margin: 24rpx 32rpx;
		padding: 32rpx 0;
		background: #ffffff;
		border-radius: 20rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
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
		color: #4a7dff;
	}

	.summary-label {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #999999;
	}

	.summary-divider {
		width: 1rpx;
		height: 48rpx;
		background: #eeeeee;
	}

	/* 列表 */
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

	.report-card {
		background: #ffffff;
		border-radius: 16rpx;
		padding: 28rpx 24rpx;
		margin-bottom: 20rpx;
	}

	.report-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 24rpx;
	}

	.report-knowledge {
		font-size: 30rpx;
		font-weight: 500;
		color: #333333;
	}

	.report-time {
		font-size: 22rpx;
		color: #999999;
	}

	.report-body {
		display: flex;
	}

	.report-stat {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.report-stat-num {
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
	}

	.report-stat-num.rate {
		color: #4a7dff;
	}

	.report-stat-num.exp {
		color: #ff9500;
	}

	.report-stat-label {
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #999999;
	}

	.report-empty {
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
