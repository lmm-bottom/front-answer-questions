<template>
	<view class="page">
		<!-- 搜索栏：点击搜索图标才请求接口 -->
		<view class="search-bar">
			<uni-icons type="search" size="18" color="#999999"></uni-icons>
			<input
				class="search-input"
				v-model="keyword"
				type="text"
				confirm-type="search"
				placeholder="搜索题目关键词"
				placeholder-class="search-placeholder"
				@confirm="doSearch"
			/>
			<uni-icons
				v-if="keyword"
				type="clear"
				size="18"
				color="#cccccc"
				@click="clearKeyword"
			></uni-icons>
			<view class="search-btn" @click="doSearch">
				<uni-icons type="search" size="16" color="#ffffff"></uni-icons>
				<text class="search-btn-text">搜索</text>
			</view>
		</view>

		<!-- 错题列表 -->
		<view class="section">
			<view class="section-header">
				<text class="section-title">错题本</text>
				<view class="header-right">
					<text class="section-count">
						{{ searchKeyword ? '找到 ' + total + ' 题' : '共 ' + total + ' 题' }}
					</text>
					<text class="select-toggle" @click="toggleSelectMode">{{ selectMode ? '完成' : '选择' }}</text>
				</view>
			</view>

			<!-- 批量操作栏 -->
			<view class="batch-bar" v-if="selectMode">
				<view class="select-all" @click="toggleSelectAll">
					<view class="checkbox" :class="{ checked: isAllSelected }">
						<text v-if="isAllSelected" class="check-mark">✓</text>
					</view>
					<text class="select-all-text">{{ isAllSelected ? '取消全选' : '全选' }}</text>
				</view>
				<view
					class="batch-remove"
					:class="{ disabled: selectedIds.length === 0 }"
					@click="batchRemove"
				>
					取消收藏{{ selectedIds.length ? '(' + selectedIds.length + ')' : '' }}
				</view>
			</view>

			<view
				class="wb-card"
				v-for="item in list"
				:key="item.id"
				@click="onCardClick(item)"
			>
				<view class="card-body">
					<view class="wb-head">
						<text class="wb-knowledge">{{ item.knowledge || '未分类' }}</text>
						<view class="wb-head-right">
							<text class="wb-date">{{ formatTime(item.createTime) }}</text>
							<view class="wb-remove" v-if="!selectMode" @click.stop="removeItem(item)">
								<uni-icons type="trash" size="18" color="#cccccc"></uni-icons>
							</view>
						</view>
					</view>
					<text class="wb-question">{{ item.question }}</text>
					<view class="wb-foot">
						<text class="wb-answer">正确答案 {{ letter(item.answer) }}</text>
						<uni-icons v-if="!selectMode" type="right" size="16" color="#cccccc"></uni-icons>
					</view>
				</view>
				<view class="card-check" v-if="selectMode">
					<view class="checkbox" :class="{ checked: isSelected(item.id) }">
						<text v-if="isSelected(item.id)" class="check-mark">✓</text>
					</view>
				</view>
			</view>

			<view class="wb-empty" v-if="!loading && list.length === 0">
				<text class="empty-text">{{ searchKeyword ? '没有找到相关错题，换个关键词试试～' : '暂无收藏的题目，答题时点「收藏」即可加入～' }}</text>
			</view>

			<view class="load-more" v-if="list.length > 0">
				<text v-if="loadingMore">加载中...</text>
				<text v-else-if="!hasMore">没有更多了</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { listWrongBook, removeCollect } from '../../api/wrongBook.js'

	const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

	export default {
		data() {
			return {
				keyword: '',
				searchKeyword: '',
				list: [],
				total: 0,
				page: 1,
				pageSize: 10,
				hasMore: false,
				loading: false,
				loadingMore: false,
				reqSeq: 0,
				selectMode: false,
				selectedIds: []
			}
		},
		computed: {
			isAllSelected() {
				return this.list.length > 0 && this.list.every(item => this.isSelected(item.id))
			}
		},
		onShow() {
			this.selectMode = false
			this.selectedIds = []
			this.loadPage(true)
		},
		onReachBottom() {
			if (this.hasMore && !this.loading && !this.loadingMore) {
				this.loadPage(false)
			}
		},
		methods: {
			letter(idx) {
				return LETTERS[idx] || (idx == null ? '-' : String(idx))
			},
			formatTime(time) {
				if (!time) return ''
				let d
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
				return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
			},
			async loadPage(reset) {
				const seq = ++this.reqSeq
				const nextPage = reset ? 1 : this.page + 1
				if (reset) {
					this.loading = true
					this.list = []
					this.total = 0
					this.hasMore = false
				} else {
					this.loadingMore = true
				}
				try {
					const res = await listWrongBook({
						keyword: this.searchKeyword,
						page: nextPage,
						pageSize: this.pageSize
					})
					if (seq !== this.reqSeq) return
					const items = (res && res.list) || []
					this.list = reset ? items : this.list.concat(items)
					this.total = (res && res.total) || 0
					this.page = nextPage
					this.hasMore = !!(res && res.hasMore)
				} catch (e) {
					if (seq === this.reqSeq && reset) {
						this.list = []
					}
				} finally {
					if (seq === this.reqSeq) {
						this.loading = false
						this.loadingMore = false
					}
				}
			},
			// 只有点击搜索图标或键盘搜索才发起请求
			doSearch() {
				this.searchKeyword = this.keyword.trim()
				this.loadPage(true)
			},
			clearKeyword() {
				this.keyword = ''
				this.searchKeyword = ''
				this.loadPage(true)
			},
			toggleSelectMode() {
				this.selectMode = !this.selectMode
				this.selectedIds = []
			},
			isSelected(id) {
				return this.selectedIds.indexOf(id) !== -1
			},
			toggleSelected(id) {
				if (this.isSelected(id)) {
					this.selectedIds = this.selectedIds.filter(x => x !== id)
				} else {
					this.selectedIds = this.selectedIds.concat([id])
				}
			},
			toggleSelectAll() {
				this.selectedIds = this.isAllSelected ? [] : this.list.map(item => item.id)
			},
			onCardClick(item) {
				if (this.selectMode) {
					this.toggleSelected(item.id)
				} else {
					this.goDetail(item)
				}
			},
			goDetail(item) {
				if (!item || !item.id) return
				uni.navigateTo({ url: '/pages/wrongbook/detail?id=' + item.id })
			},
			batchRemove() {
				if (!this.selectedIds.length) {
					uni.showToast({ title: '请先选择要取消收藏的错题', icon: 'none' })
					return
				}
				const count = this.selectedIds.length
				uni.showModal({
					title: '提示',
					content: `确定取消收藏选中的 ${count} 道错题吗？`,
					success: async (res) => {
						if (!res.confirm) return
						try {
							for (const id of this.selectedIds.slice()) {
								await removeCollect(id)
							}
							this.selectMode = false
							this.selectedIds = []
							this.loadPage(true)
							uni.showToast({ title: '已取消收藏', icon: 'success' })
						} catch (e) {
							// 错误提示已在 request 封装里处理
						}
					}
				})
			},
			removeItem(item) {
				uni.showModal({
					title: '提示',
					content: '确定从错题本移除这道题吗？',
					success: async (res) => {
						if (res.confirm) {
							try {
								await removeCollect(item.id)
								this.loadPage(true)
								uni.showToast({ title: '已移除', icon: 'success' })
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
		padding-bottom: 40rpx;
	}

	.search-bar {
		display: flex;
		align-items: center;
		margin: 24rpx 32rpx 0;
		padding: 0 12rpx 0 24rpx;
		height: 84rpx;
		background: #ffffff;
		border-radius: 20rpx;
	}

	.search-input {
		flex: 1;
		height: 84rpx;
		margin: 0 12rpx;
		font-size: 28rpx;
		color: #333333;
	}

	.search-placeholder {
		color: #bbbbbb;
	}

	.search-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 60rpx;
		padding: 0 20rpx;
		background: #4a7dff;
		border-radius: 12rpx;
		flex-shrink: 0;
	}

	.search-btn-text {
		margin-left: 6rpx;
		font-size: 24rpx;
		color: #ffffff;
	}

	.section {
		margin: 32rpx 32rpx 0;
	}

	.section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 20rpx;
	}

	.section-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
	}

	.header-right {
		display: flex;
		align-items: center;
	}

	.section-count {
		font-size: 26rpx;
		color: #999999;
		margin-right: 24rpx;
	}

	.select-toggle {
		font-size: 26rpx;
		color: #4a7dff;
	}

	.batch-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 20rpx 24rpx;
		margin-bottom: 20rpx;
	}

	.select-all {
		display: flex;
		align-items: center;
	}

	.select-all-text {
		margin-left: 16rpx;
		font-size: 28rpx;
		color: #333333;
	}

	.batch-remove {
		padding: 12rpx 24rpx;
		background: #e64340;
		color: #ffffff;
		font-size: 26rpx;
		border-radius: 30rpx;
	}

	.batch-remove.disabled {
		background: #d9d9d9;
	}

	.checkbox {
		width: 40rpx;
		height: 40rpx;
		border-radius: 50%;
		border: 2rpx solid #cccccc;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.checkbox.checked {
		background: #4a7dff;
		border-color: #4a7dff;
	}

	.check-mark {
		font-size: 24rpx;
		color: #ffffff;
		line-height: 1;
	}

	.wb-card {
		display: flex;
		align-items: center;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 20rpx;
	}

	.card-body {
		flex: 1;
		min-width: 0;
	}

	.card-check {
		margin-left: 20rpx;
	}

	.wb-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16rpx;
	}

	.wb-knowledge {
		font-size: 22rpx;
		color: #4a7dff;
		background: #eef2ff;
		padding: 6rpx 16rpx;
		border-radius: 20rpx;
	}

	.wb-head-right {
		display: flex;
		align-items: center;
	}

	.wb-date {
		font-size: 22rpx;
		color: #bbbbbb;
		margin-right: 12rpx;
	}

	.wb-remove {
		padding: 4rpx;
	}

	.wb-question {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		overflow: hidden;
		font-size: 30rpx;
		font-weight: 500;
		color: #333333;
		line-height: 1.6;
	}

	.wb-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 20rpx;
		padding-top: 16rpx;
		border-top: 1rpx solid #f5f5f5;
	}

	.wb-answer {
		font-size: 24rpx;
		color: #07c160;
	}

	.wb-empty {
		background: #ffffff;
		border-radius: 16rpx;
		padding: 48rpx 24rpx;
		text-align: center;
	}

	.empty-text {
		font-size: 26rpx;
		color: #bbbbbb;
	}

	.load-more {
		padding: 24rpx 0;
		text-align: center;
		font-size: 24rpx;
		color: #bbbbbb;
	}
</style>
