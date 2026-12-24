<template>
	<view class="ai-answer">
		<view
			v-for="(block, bi) in blocks"
			:key="bi"
			class="md-block"
			:class="block.type === 'li' ? 'md-li' : 'md-p'"
		>
			<text v-if="block.type === 'li'" class="md-marker">{{ block.marker }}</text>
			<view class="md-body">
				<text
					v-for="(seg, si) in block.segments"
					:key="si"
					class="md-seg"
					:class="{ 'md-bold': seg.bold, 'md-code': seg.code }"
				>{{ seg.text }}</text>
			</view>
		</view>
		<view v-if="showDisclaimer" class="md-disclaimer">
			<text class="md-disclaimer-text">本回答由 AI 生成，内容仅供参考，请仔细甄别</text>
		</view>
	</view>
</template>

<script>
	// 解析行内 Markdown 片段：**加粗** 和 `行内代码`
	function parseInline(text) {
		const segments = []
		const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g
		let last = 0
		let match
		while ((match = regex.exec(text)) !== null) {
			if (match.index > last) {
				segments.push({ text: text.slice(last, match.index), bold: false, code: false })
			}
			const token = match[0]
			if (token.slice(0, 2) === '**') {
				segments.push({ text: token.slice(2, -2), bold: true, code: false })
			} else {
				segments.push({ text: token.slice(1, -1), bold: false, code: true })
			}
			last = regex.lastIndex
		}
		if (last < text.length) {
			segments.push({ text: text.slice(last), bold: false, code: false })
		}
		return segments
	}

	// 解析为块级结构：段落 / 列表项（支持 - * • 和 1. 2. 编号）
	function parseBlocks(content) {
		if (!content) return []
		// 兼容 AI 偶然输出字面量 \n 的情况
		const normalized = String(content).replace(/\\n/g, '\n').replace(/\r\n?/g, '\n')
		const blocks = []
		const lines = normalized.split('\n')
		for (let i = 0; i < lines.length; i++) {
			let line = lines[i].trim()
			if (!line) continue
			// 忽略 markdown 代码块围栏
			if (/^```/.test(line)) continue
			// 去掉标题符号（# 标题 → 普通加粗段落）
			line = line.replace(/^#{1,6}\s+/, '')

			let type = 'p'
			let marker = ''
			const bulletMatch = line.match(/^[-*•]\s+(.*)$/)
			const numMatch = line.match(/^(\d+)[.、)]\s+(.*)$/)
			if (bulletMatch) {
				type = 'li'
				marker = '•'
				line = bulletMatch[1]
			} else if (numMatch) {
				type = 'li'
				marker = numMatch[1] + '.'
				line = numMatch[2]
			}

			blocks.push({
				type,
				marker,
				segments: parseInline(line)
			})
		}
		return blocks
	}

	export default {
		name: 'AiAnswer',
		props: {
			// AI 返回的 Markdown 文本（解析内容）
			content: {
				type: String,
				default: ''
			},
			// 是否显示「本回答由 AI 生成」免责声明
			showDisclaimer: {
				type: Boolean,
				default: true
			}
		},
		computed: {
			blocks() {
				return parseBlocks(this.content)
			}
		}
	}
</script>

<style lang="scss" scoped>
	.ai-answer {
		width: 100%;
	}

	.md-block {
		display: flex;
		align-items: flex-start;
	}

	.md-block + .md-block {
		margin-top: 12rpx;
	}

	.md-marker {
		flex-shrink: 0;
		width: 32rpx;
		font-size: 26rpx;
		line-height: 1.7;
		font-weight: bold;
		color: #4a7dff;
	}

	.md-body {
		flex: 1;
		min-width: 0;
		font-size: 26rpx;
		line-height: 1.7;
		color: #333333;
		word-break: break-word;
	}

	.md-seg {
		font-size: 26rpx;
		line-height: 1.7;
		color: #333333;
	}

	.md-bold {
		font-weight: bold;
		color: #1f2329;
	}

	.md-code {
		font-family: Consolas, Menlo, Monaco, monospace;
		font-size: 24rpx;
		color: #c7254e;
		background-color: #eef0f4;
		padding: 2rpx 8rpx;
		border-radius: 6rpx;
	}

	.md-disclaimer {
		margin-top: 20rpx;
		padding-top: 16rpx;
		border-top: 1rpx solid #e8eaed;
	}

	.md-disclaimer-text {
		font-size: 22rpx;
		color: #aaaaaa;
		line-height: 1.5;
	}
</style>
