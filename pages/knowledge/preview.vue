<template>
	<view class="page">
		<view v-if="loading" class="state-box">
			<text class="state-text">加载中...</text>
		</view>

		<view v-else-if="!data" class="state-box">
			<text class="state-text">文件不存在或无法预览</text>
		</view>

		<view v-else class="preview-card">
			<view class="preview-head">
				<text class="file-type">{{ (data.fileType || 'txt').toUpperCase() }}</text>
				<view class="file-meta">
					<text class="file-name">{{ data.fileName }}</text>
					<text class="file-tip" v-if="data.truncated">内容较长，仅展示前 20 万字</text>
					<text class="file-sub" v-else-if="isCsv">共 {{ csvTotal }} 行 · {{ csvHeaders.length }} 列，左右滑动查看</text>
				</view>
			</view>

			<!-- CSV：表格化预览，支持横向滚动与分批加载 -->
			<view v-if="isCsv" class="csv-wrap">
				<scroll-view scroll-x scroll-y class="csv-scroll" @scrolltolower="onScrollToLower">
					<view class="csv-table" :style="{ width: (csvHeaders.length * 240) + 'rpx' }">
						<view class="csv-row csv-head">
							<text class="csv-cell" v-for="(h, hi) in csvHeaders" :key="'h' + hi">{{ h }}</text>
						</view>
						<view class="csv-row" v-for="(row, ri) in visibleRows" :key="'r' + ri">
							<text class="csv-cell" v-for="(cell, ci) in row" :key="'c' + ci">{{ cell }}</text>
						</view>
					</view>
				</scroll-view>
				<view class="csv-more" v-if="csvRows.length > visibleRows.length" @click="loadMoreRows">
					加载更多（已显示 {{ visibleRows.length }} / {{ csvRows.length }} 行）
				</view>
				<view class="csv-more muted" v-else-if="csvRows.length">已显示全部 {{ csvRows.length }} 行</view>
			</view>

			<!-- MD / TXT / 其它格式的解析文本 -->
			<scroll-view v-else scroll-y class="content-wrap">
				<text class="content" user-select>{{ data.content || '暂无可预览内容，请等待解析完成后重试' }}</text>
			</scroll-view>
		</view>
	</view>
</template>

<script>
	import { getKnowledgeText } from '../../api/knowledge.js'

	const INITIAL_ROWS = 80
	const LOAD_STEP = 80

	/** 简易 CSV 解析：兼容引号包裹、字段内逗号/换行、"" 转义 */
	function parseCsv(text) {
		const src = (text || '').replace(/^\uFEFF/, '')
		const rows = []
		let row = []
		let cell = ''
		let inQuotes = false
		for (let i = 0; i < src.length; i++) {
			const ch = src[i]
			if (inQuotes) {
				if (ch === '"') {
					if (src[i + 1] === '"') {
						cell += '"'
						i++
					} else {
						inQuotes = false
					}
				} else {
					cell += ch
				}
			} else if (ch === '"') {
				inQuotes = true
			} else if (ch === ',') {
				row.push(cell)
				cell = ''
			} else if (ch === '\n') {
				row.push(cell)
				rows.push(row)
				row = []
				cell = ''
			} else if (ch !== '\r') {
				cell += ch
			}
		}
		if (cell.length || row.length) {
			row.push(cell)
			rows.push(row)
		}
		return rows.filter(r => r.some(c => c.trim() !== ''))
	}

	export default {
		data() {
			return {
				data: null,
				loading: true,
				id: null,
				isCsv: false,
				csvHeaders: [],
				csvRows: [],
				csvShown: INITIAL_ROWS
			}
		},
		computed: {
			csvTotal() {
				return this.csvRows.length
			},
			visibleRows() {
				return this.csvRows.slice(0, this.csvShown)
			}
		},
		onLoad(options) {
			this.id = options.id
			this.loadText()
		},
		methods: {
			onScrollToLower(e) {
				// 横向滑到最右也会触发 scrolltolower，只处理纵向触底
				if (e && e.detail && e.detail.direction && e.detail.direction !== 'bottom') return
				this.loadMoreRows()
			},
			loadMoreRows() {
				if (this.csvShown >= this.csvRows.length) return
				this.csvShown = Math.min(this.csvShown + LOAD_STEP, this.csvRows.length)
			},
			async loadText() {
				this.loading = true
				try {
					this.data = await getKnowledgeText(this.id)
					if (this.data && this.data.fileName) {
						uni.setNavigationBarTitle({ title: this.data.fileName })
					}
					if (this.data && this.data.fileType === 'csv') {
						const parsed = parseCsv(this.data.content)
						this.csvHeaders = parsed.length ? parsed[0] : []
						this.csvRows = parsed.slice(1)
						this.csvShown = INITIAL_ROWS
						this.isCsv = true
					} else {
						this.isCsv = false
					}
				} catch (e) {
					this.data = null
				} finally {
					this.loading = false
				}
			}
		}
	}
</script>

<style lang="scss" scoped>
	.page {
		min-height: 100vh;
		background: #f7f8fa;
		padding: 24rpx 24rpx 40rpx;
		box-sizing: border-box;
	}

	.state-box {
		display: flex;
		align-items: center;
		justify-content: center;
		padding-top: 200rpx;
	}

	.state-text {
		font-size: 28rpx;
		color: #999999;
	}

	.preview-card {
		display: flex;
		flex-direction: column;
		height: calc(100vh - 48rpx);
		background: #ffffff;
		border-radius: 20rpx;
		overflow: hidden;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.03);
	}

	.preview-head {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		padding: 24rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.file-type {
		flex-shrink: 0;
		padding: 8rpx 14rpx;
		margin-right: 16rpx;
		background: #eef2ff;
		border-radius: 10rpx;
		font-size: 22rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.file-meta {
		flex: 1;
		min-width: 0;
	}

	.file-name {
		display: block;
		font-size: 28rpx;
		font-weight: 600;
		color: #333333;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.file-tip {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #ff9500;
	}

	.file-sub {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #999999;
	}

	.content-wrap {
		flex: 1;
		height: calc(100vh - 220rpx);
		min-height: 0;
		padding: 24rpx;
		box-sizing: border-box;
	}

	.content {
		display: block;
		font-size: 26rpx;
		line-height: 1.7;
		color: #333333;
		white-space: pre-wrap;
		word-break: normal;
	}

	.csv-wrap {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	/* 微信小程序 scroll-view 纵向滚动必须有明确高度，仅靠 flex:1 会滚不动 */
	.csv-scroll {
		flex: 1;
		height: calc(100vh - 270rpx);
		min-height: 200rpx;
		white-space: nowrap;
	}

	.csv-table {
		display: flex;
		flex-direction: column;
		white-space: normal;
	}

	.csv-row {
		display: flex;
		border-bottom: 1rpx solid #f0f1f3;
	}

	.csv-head {
		position: sticky;
		top: 0;
		z-index: 2;
		background: #eef2ff;
	}

	.csv-cell {
		width: 240rpx;
		flex-shrink: 0;
		box-sizing: border-box;
		padding: 16rpx 14rpx;
		border-right: 1rpx solid #f0f1f3;
		font-size: 24rpx;
		line-height: 1.5;
		color: #444444;
		word-break: break-word;
	}

	.csv-head .csv-cell {
		font-weight: 600;
		color: #2f5fd0;
	}

	.csv-more {
		flex-shrink: 0;
		padding: 22rpx 0;
		text-align: center;
		font-size: 24rpx;
		color: #4a7dff;
		border-top: 1rpx solid #f0f0f0;
	}

	.csv-more.muted {
		color: #aaaaaa;
	}
</style>
