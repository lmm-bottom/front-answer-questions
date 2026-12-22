<template>
	<view class="page">
		<view class="header">
			<text class="title">我的知识库</text>
			<view class="upload-btn" @click="upload">
				<uni-icons type="plusempty" size="20" color="#4a7dff"></uni-icons>
				<text class="upload-text">上传</text>
			</view>
		</view>

		<view class="empty">
			<view class="empty-icon">
				<uni-icons type="folder" size="48" color="#4a7dff"></uni-icons>
			</view>
			<text class="empty-title">还没有资料</text>
			<text class="empty-desc">上传资料后，AI 会基于你的私有文档生成题目</text>
			<button class="btn" @click="upload">上传资料</button>
		</view>
	</view>
</template>

<script>
	export default {
		methods: {
			upload() {
				uni.showToast({ title: '上传功能开发中', icon: 'none' })
			}
		}
	}
</script>

<style lang="scss" scoped>
	.page {
		min-height: 100vh;
		background: #f7f8fa;
	}

	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 24rpx 40rpx;
		background: #ffffff;
	}

	.title {
		font-size: 34rpx;
		font-weight: bold;
		color: #333333;
	}

	.upload-btn {
		display: flex;
		align-items: center;
		padding: 10rpx 24rpx;
		background: #eef2ff;
		border-radius: 32rpx;
	}

	.upload-text {
		margin-left: 6rpx;
		font-size: 26rpx;
		color: #4a7dff;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 200rpx;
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
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
	}

	.empty-desc {
		margin-top: 16rpx;
		font-size: 26rpx;
		color: #999999;
		text-align: center;
		padding: 0 60rpx;
	}

	.btn {
		margin-top: 48rpx;
		width: 320rpx;
		height: 88rpx;
		line-height: 88rpx;
		background: #4a7dff;
		color: #ffffff;
		font-size: 30rpx;
		border-radius: 44rpx;
	}
</style>
