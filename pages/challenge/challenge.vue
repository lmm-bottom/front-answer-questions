<template>
	<view class="page">
		<view class="empty">
			<view class="empty-icon">
				<uni-icons type="flag" size="48" color="#4a7dff"></uni-icons>
			</view>
			<text class="empty-title">闯关答题</text>
			<text class="empty-desc">输入知识点，AI 帮你出题闯关</text>
			<button class="btn" @click="goHome">去首页开始闯关</button>
		</view>
	</view>
</template>

<script>
	export default {
		methods: {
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
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.empty-icon {
		width: 160rpx;
		height: 160rpx;
		background: #eef2ff;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 32rpx;
	}

	.empty-title {
		font-size: 36rpx;
		font-weight: bold;
		color: #333333;
	}

	.empty-desc {
		margin-top: 16rpx;
		font-size: 26rpx;
		color: #999999;
	}

	.btn {
		margin-top: 48rpx;
		width: 360rpx;
		height: 88rpx;
		line-height: 88rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 30rpx;
		border-radius: 44rpx;
	}
</style>
