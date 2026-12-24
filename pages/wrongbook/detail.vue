<template>
	<view class="page">
		<view v-if="loading" class="state-box">
			<text class="state-text">加载中...</text>
		</view>

		<view v-else-if="!detail" class="state-box">
			<text class="state-text">错题不存在或已被移除</text>
		</view>

		<view v-else class="detail-card">
			<view class="wb-head">
				<text class="wb-knowledge">{{ detail.knowledge || '未分类' }}</text>
				<view class="wb-remove" @click="removeItem">
					<uni-icons type="trash" size="20" color="#cccccc"></uni-icons>
				</view>
			</view>

			<text class="wb-question">{{ detail.question }}</text>

			<view class="wb-options">
				<view
					class="wb-option"
					v-for="(opt, idx) in detail.options"
					:key="idx"
					:class="{ 'wb-correct': idx === detail.answer }"
				>
					<text class="wb-letter">{{ letter(idx) }}</text>
					<text class="wb-opt-text">{{ opt }}</text>
				</view>
			</view>

			<view class="wb-analysis" v-if="detail.analysis">
				<text class="wb-analysis-label">AI 解析</text>
				<ai-answer :content="detail.analysis" />
			</view>
		</view>
	</view>
</template>

<script>
	import { getWrongBookDetail, removeCollect } from '../../api/wrongBook.js'
	import AiAnswer from '../../components/ai-answer/ai-answer.vue'

	const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

	export default {
		components: { AiAnswer },
		data() {
			return {
				detail: null,
				loading: true,
				id: null
			}
		},
		onLoad(options) {
			this.id = options.id
			this.loadDetail()
		},
		methods: {
			letter(idx) {
				return LETTERS[idx] || String(idx)
			},
			async loadDetail() {
				this.loading = true
				try {
					this.detail = await getWrongBookDetail(this.id)
				} catch (e) {
					this.detail = null
				} finally {
					this.loading = false
				}
			},
			removeItem() {
				uni.showModal({
					title: '提示',
					content: '确定从错题本移除这道题吗？',
					success: async (res) => {
						if (res.confirm) {
							try {
								await removeCollect(this.detail.id)
								uni.showToast({ title: '已移除', icon: 'success' })
								setTimeout(() => uni.navigateBack(), 500)
							} catch (e) {
								// 错误提示已在 request 封装里处理
							}
						}
					}
				})
			}
		}
	}
</script>

<style lang="scss" scoped>
	.page {
		min-height: 100vh;
		background: #f7f8fa;
		padding: 24rpx 32rpx 40rpx;
		box-sizing: border-box;
	}

	.state-box {
		background: #ffffff;
		border-radius: 16rpx;
		padding: 80rpx 24rpx;
		text-align: center;
	}

	.state-text {
		font-size: 28rpx;
		color: #999999;
	}

	.detail-card {
		background: #ffffff;
		border-radius: 16rpx;
		padding: 28rpx 24rpx;
	}

	.wb-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16rpx;
	}

	.wb-knowledge {
		font-size: 24rpx;
		color: #4a7dff;
		background: #eef2ff;
		padding: 4rpx 16rpx;
		border-radius: 20rpx;
	}

	.wb-remove {
		padding: 8rpx;
	}

	.wb-question {
		display: block;
		font-size: 30rpx;
		font-weight: 500;
		color: #333333;
		line-height: 1.6;
		margin-bottom: 20rpx;
	}

	.wb-options {
		display: flex;
		flex-direction: column;
	}

	.wb-option {
		display: flex;
		align-items: center;
		padding: 14rpx 16rpx;
		border-radius: 12rpx;
		border: 2rpx solid #eeeeee;
		margin-bottom: 12rpx;
	}

	.wb-option.wb-correct {
		border-color: #07c160;
		background: #e8f8ee;
	}

	.wb-letter {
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

	.wb-option.wb-correct .wb-letter {
		background: #07c160;
		color: #ffffff;
	}

	.wb-opt-text {
		flex: 1;
		font-size: 28rpx;
		color: #333333;
		line-height: 1.5;
	}

	.wb-analysis {
		margin-top: 20rpx;
		padding: 20rpx;
		background: #f7f8fa;
		border-radius: 12rpx;
	}

	.wb-analysis-label {
		display: block;
		font-size: 22rpx;
		color: #999999;
		margin-bottom: 10rpx;
	}
</style>
