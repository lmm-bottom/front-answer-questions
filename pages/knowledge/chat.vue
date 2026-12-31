<template>
	<view class="page">
		<!-- 顶部提问范围切换 -->
		<view class="scope-bar" @click="openPicker">
			<view class="scope-left">
				<text class="scope-label">提问范围</text>
				<text class="scope-value">{{ scopeText }}</text>
			</view>
			<view class="scope-right">
				<text class="scope-switch">切换</text>
				<uni-icons type="arrowdown" size="14" color="#4a7dff"></uni-icons>
			</view>
		</view>

		<!-- 消息区 -->
		<scroll-view scroll-y class="msg-list" :scroll-into-view="scrollTarget">
			<view v-if="!messages.length" class="empty">
				<view class="empty-icon">
					<uni-icons type="chat" size="44" color="#4a7dff"></uni-icons>
				</view>
				<text class="empty-title">向知识库提问</text>
				<text class="empty-desc">AI 将基于所选资料回答，并展示引用来源</text>
				<view class="quick-list">
					<text class="quick-item" v-for="(q, i) in quickQuestions" :key="i" @click="send(q)">{{ q }}</text>
				</view>
			</view>

			<view v-else class="msg-wrap">
				<view
					v-for="(msg, idx) in messages"
					:key="idx"
					:id="'msg-' + idx"
					class="msg-row"
					:class="msg.role === 'user' ? 'user' : 'assistant'"
				>
					<view v-if="msg.role === 'user'" class="bubble user-bubble">
						<text>{{ msg.content }}</text>
					</view>

					<view v-else class="ai-block">
						<view class="bubble ai-bubble">
							<text v-if="msg.loading" class="loading-text">正在检索资料并思考...</text>
							<ai-answer v-else :content="msg.content" />
						</view>

						<view class="sources" v-if="!msg.loading && msg.sources && msg.sources.length">
							<text class="sources-title">引用来源</text>
							<view class="source-item" v-for="s in msg.sources" :key="s.index" @click="previewSource(s)">
								<text class="source-index">[{{ s.index }}]</text>
								<view class="source-info">
									<text class="source-file">{{ s.fileName }} · {{ s.pageLabel }}</text>
									<text class="source-excerpt">{{ s.excerpt }}</text>
								</view>
								<uni-icons type="arrowright" size="14" color="#bbbbbb"></uni-icons>
							</view>
						</view>
					</view>
				</view>
			</view>
		</scroll-view>

		<!-- 底部输入栏 -->
		<view class="input-bar">
			<input
				class="question-input"
				v-model="inputText"
				type="text"
				confirm-type="send"
				placeholder="向知识库提问..."
				placeholder-class="input-placeholder"
				:disabled="sending"
				@confirm="send()"
			/>
			<view class="send-btn" :class="{ disabled: sending || !inputText.trim() }" @click="send()">
				<uni-icons type="paperplane" size="18" color="#ffffff"></uni-icons>
			</view>
		</view>

		<!-- 范围选择弹层 -->
		<view v-if="pickerOpen" class="picker-mask" @click="closePicker">
			<view class="picker-panel" @click.stop>
				<view class="picker-head">
					<text class="picker-title">选择提问范围</text>
					<uni-icons type="closeempty" size="20" color="#999999" @click="closePicker"></uni-icons>
				</view>

				<view class="scope-options">
					<view
						class="scope-option"
						:class="{ active: pickerTab === 'ALL' }"
						@click="pickerTab = 'ALL'"
					>
						<text>整个知识库</text>
						<text class="option-sub">{{ readyDocs.length }} 份已解析资料</text>
					</view>
					<view
						class="scope-option"
						:class="{ active: pickerTab === 'DOCUMENT' }"
						@click="pickerTab = 'DOCUMENT'"
					>
						<text>指定文件</text>
						<text class="option-sub">单选</text>
					</view>
					<view
						class="scope-option"
						:class="{ active: pickerTab === 'DOCUMENTS' }"
						@click="pickerTab = 'DOCUMENTS'"
					>
						<text>多个文件</text>
						<text class="option-sub">多选</text>
					</view>
				</view>

				<scroll-view v-if="pickerTab !== 'ALL'" scroll-y class="picker-docs">
					<view v-if="!readyDocs.length" class="picker-empty">暂无已解析完成的资料</view>
					<view
						v-for="doc in readyDocs"
						:key="doc.id"
						class="picker-doc"
						@click="togglePickerDoc(doc)"
					>
						<view class="check-box" :class="{ checked: isPickerChecked(doc.id) }">
							<text v-if="isPickerChecked(doc.id)" class="check-mark">✓</text>
						</view>
						<text class="picker-doc-name">{{ doc.fileName }}</text>
					</view>
				</scroll-view>

				<view class="picker-foot" @click="confirmPicker">确定</view>
			</view>
		</view>
	</view>
</template>

<script>
	import AiAnswer from '../../components/ai-answer/ai-answer.vue'
	import { listKnowledge, askKnowledge, downloadKnowledgeFile } from '../../api/knowledge.js'

	const QUICK_QUESTIONS = [
		'帮我总结这份资料的重点',
		'列出核心知识点',
		'整理 20 个面试重点',
		'解释主要内容与结论'
	]

	export default {
		components: { AiAnswer },
		data() {
			return {
				docs: [],
				scope: 'ALL',
				selectedIds: [],
				messages: [],
				inputText: '',
				sending: false,
				scrollTarget: '',
				quickQuestions: QUICK_QUESTIONS,
				pickerOpen: false,
				pickerTab: 'ALL',
				tempSingleId: null,
				tempMultiIds: []
			}
		},
		computed: {
			readyDocs() {
				return this.docs.filter(d => d.status === 'READY')
			},
			scopeText() {
				if (this.scope === 'ALL') {
					return '整个知识库（' + this.readyDocs.length + ' 份）'
				}
				const names = this.readyDocs
					.filter(d => this.selectedIds.includes(d.id))
					.map(d => d.fileName)
				if (!names.length) return '未选择资料'
				if (names.length === 1) return names[0]
				return '已选 ' + names.length + ' 份资料：' + names[0] + ' 等'
			}
		},
		onLoad() {
			this.loadDocs()
		},
		methods: {
			async loadDocs() {
				try {
					this.docs = await listKnowledge('') || []
				} catch (e) {
					this.docs = []
				}
			},

			// ---------- 范围选择 ----------
			openPicker() {
				this.pickerTab = this.scope
				this.tempSingleId = this.scope === 'DOCUMENT' ? this.selectedIds[0] || null : null
				this.tempMultiIds = this.scope === 'DOCUMENTS' ? [...this.selectedIds] : []
				this.pickerOpen = true
			},
			closePicker() {
				this.pickerOpen = false
			},
			isPickerChecked(id) {
				return this.pickerTab === 'DOCUMENT'
					? this.tempSingleId === id
					: this.tempMultiIds.includes(id)
			},
			togglePickerDoc(doc) {
				if (this.pickerTab === 'DOCUMENT') {
					this.tempSingleId = this.tempSingleId === doc.id ? null : doc.id
				} else {
					const idx = this.tempMultiIds.indexOf(doc.id)
					if (idx >= 0) this.tempMultiIds.splice(idx, 1)
					else this.tempMultiIds.push(doc.id)
				}
			},
			confirmPicker() {
				let ids = []
				if (this.pickerTab === 'DOCUMENT') {
					if (!this.tempSingleId) {
						uni.showToast({ title: '请选择一份资料', icon: 'none' })
						return
					}
					ids = [this.tempSingleId]
				} else if (this.pickerTab === 'DOCUMENTS') {
					if (!this.tempMultiIds.length) {
						uni.showToast({ title: '请至少选择一份资料', icon: 'none' })
						return
					}
					ids = [...this.tempMultiIds]
				}
				const changed = this.scope !== this.pickerTab
					|| ids.join(',') !== this.selectedIds.join(',')
				this.scope = this.pickerTab
				this.selectedIds = ids
				this.pickerOpen = false
				if (changed && this.messages.length) {
					this.messages = []
					uni.showToast({ title: '已切换范围，开始新对话', icon: 'none' })
				}
			},

			// ---------- 问答 ----------
			async send(preset) {
				if (this.sending) return
				const question = (preset !== undefined ? preset : this.inputText).trim()
				if (!question) return
				if (!this.readyDocs.length) {
					uni.showToast({ title: '请先上传并解析资料', icon: 'none' })
					return
				}
				this.inputText = ''
				this.sending = true
				this.messages.push({ role: 'user', content: question })
				this.messages.push({ role: 'assistant', content: '', sources: [], loading: true })
				this.scrollToBottom()

				try {
					const res = await askKnowledge({
						scope: this.scope,
						documentIds: this.scope === 'ALL' ? [] : this.selectedIds,
						question
					})
					const last = this.messages[this.messages.length - 1]
					last.loading = false
					last.content = (res && res.answer) || '暂无回答'
					last.sources = (res && res.sources) || []
				} catch (e) {
					const last = this.messages[this.messages.length - 1]
					last.loading = false
					last.content = (e && e.message) || '回答失败，请稍后重试'
					last.sources = []
				} finally {
					this.sending = false
					this.scrollToBottom()
				}
			},

			scrollToBottom() {
				this.$nextTick(() => {
					this.scrollTarget = 'msg-' + (this.messages.length - 1)
				})
			},

			async previewSource(source) {
				const doc = this.readyDocs.find(d => d.id === source.documentId)
				if (doc && ['pdf', 'docx', 'xlsx', 'xls'].includes(doc.fileType)) {
					uni.showLoading({ title: '加载文件中...', mask: true })
					try {
						const filePath = await downloadKnowledgeFile(doc.id)
						uni.hideLoading()
						uni.openDocument({
							filePath,
							fileType: doc.fileType,
							showMenu: false,
							fail: () => {
								uni.navigateTo({ url: '/pages/knowledge/preview?id=' + doc.id })
							}
						})
					} catch (e) {
						uni.hideLoading()
						uni.navigateTo({ url: '/pages/knowledge/preview?id=' + doc.id })
					}
				} else {
					uni.navigateTo({ url: '/pages/knowledge/preview?id=' + source.documentId })
				}
			}
		}
	}
</script>

<style lang="scss" scoped>
	.page {
		display: flex;
		flex-direction: column;
		height: 100vh;
		background: #f7f8fa;
	}

	.scope-bar {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 20rpx 28rpx;
		background: #ffffff;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.scope-left {
		flex: 1;
		min-width: 0;
	}

	.scope-label {
		display: block;
		font-size: 20rpx;
		color: #999999;
	}

	.scope-value {
		display: block;
		margin-top: 4rpx;
		font-size: 28rpx;
		font-weight: 600;
		color: #333333;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.scope-right {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		margin-left: 16rpx;
	}

	.scope-switch {
		margin-right: 6rpx;
		font-size: 24rpx;
		color: #4a7dff;
	}

	.msg-list {
		flex: 1;
		min-height: 0;
		padding: 24rpx;
		box-sizing: border-box;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 120rpx;
	}

	.empty-icon {
		width: 120rpx;
		height: 120rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #eef2ff;
		border-radius: 50%;
	}

	.empty-title {
		margin-top: 28rpx;
		font-size: 32rpx;
		font-weight: bold;
		color: #333333;
	}

	.empty-desc {
		margin-top: 12rpx;
		font-size: 24rpx;
		color: #999999;
		text-align: center;
	}

	.quick-list {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
		margin-top: 48rpx;
		width: 100%;
	}

	.quick-item {
		padding: 16rpx 32rpx;
		background: #ffffff;
		border: 1rpx solid #e4e9f7;
		border-radius: 36rpx;
		font-size: 25rpx;
		color: #4a7dff;
	}

	.msg-wrap {
		display: flex;
		flex-direction: column;
		gap: 28rpx;
	}

	.msg-row {
		display: flex;
		width: 100%;
	}

	.msg-row.user {
		justify-content: flex-end;
	}

	.bubble {
		max-width: 88%;
		padding: 20rpx 24rpx;
		border-radius: 20rpx;
		font-size: 28rpx;
		line-height: 1.6;
	}

	.user-bubble {
		background: #4a7dff;
		color: #ffffff;
		border-bottom-right-radius: 6rpx;
	}

	.ai-block {
		width: 100%;
	}

	.ai-bubble {
		width: 100%;
		box-sizing: border-box;
		background: #ffffff;
		color: #333333;
		border-bottom-left-radius: 6rpx;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.03);
	}

	.loading-text {
		font-size: 26rpx;
		color: #999999;
	}

	.sources {
		margin-top: 16rpx;
		padding: 16rpx 20rpx;
		background: #ffffff;
		border-radius: 16rpx;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.03);
	}

	.sources-title {
		display: block;
		margin-bottom: 10rpx;
		font-size: 22rpx;
		font-weight: 600;
		color: #4a7dff;
	}

	.source-item {
		display: flex;
		align-items: flex-start;
		padding: 14rpx 0;
		border-top: 1rpx solid #f2f3f5;
	}

	.source-index {
		flex-shrink: 0;
		margin-right: 12rpx;
		font-size: 22rpx;
		color: #4a7dff;
	}

	.source-info {
		flex: 1;
		min-width: 0;
	}

	.source-file {
		display: block;
		font-size: 24rpx;
		font-weight: 500;
		color: #333333;
	}

	.source-excerpt {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		line-height: 1.5;
		color: #999999;
	}

	.input-bar {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 16rpx 24rpx;
		padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
		background: #ffffff;
		border-top: 1rpx solid #f0f0f0;
	}

	.question-input {
		flex: 1;
		height: 76rpx;
		padding: 0 24rpx;
		background: #f5f6f8;
		border-radius: 38rpx;
		font-size: 26rpx;
		color: #333333;
	}

	.input-placeholder {
		color: #b0b0b0;
	}

	.send-btn {
		flex-shrink: 0;
		width: 76rpx;
		height: 76rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #4a7dff;
		border-radius: 50%;
	}

	.send-btn.disabled {
		background: #c8d4f7;
	}

	.picker-mask {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.45);
		z-index: 100;
		display: flex;
		align-items: flex-end;
	}

	.picker-panel {
		width: 100%;
		max-height: 75vh;
		display: flex;
		flex-direction: column;
		background: #ffffff;
		border-radius: 28rpx 28rpx 0 0;
		padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
	}

	.picker-head {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 28rpx 32rpx 16rpx;
	}

	.picker-title {
		font-size: 30rpx;
		font-weight: bold;
		color: #333333;
	}

	.scope-options {
		flex-shrink: 0;
		display: flex;
		gap: 12rpx;
		padding: 0 32rpx 20rpx;
	}

	.scope-option {
		flex: 1;
		padding: 16rpx 10rpx;
		text-align: center;
		background: #f5f6f8;
		border-radius: 14rpx;
		font-size: 24rpx;
		color: #555555;
	}

	.scope-option.active {
		background: #eef2ff;
		color: #4a7dff;
		font-weight: 600;
	}

	.option-sub {
		display: block;
		margin-top: 4rpx;
		font-size: 20rpx;
		font-weight: normal;
		color: #999999;
	}

	.picker-docs {
		flex: 1;
		min-height: 160rpx;
		max-height: 45vh;
		padding: 0 32rpx;
		box-sizing: border-box;
	}

	.picker-empty {
		padding: 40rpx 0;
		text-align: center;
		font-size: 24rpx;
		color: #999999;
	}

	.picker-doc {
		display: flex;
		align-items: center;
		padding: 20rpx 0;
		border-top: 1rpx solid #f2f3f5;
	}

	.check-box {
		flex-shrink: 0;
		width: 36rpx;
		height: 36rpx;
		margin-right: 16rpx;
		border: 2rpx solid #cccccc;
		border-radius: 8rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.check-box.checked {
		background: #4a7dff;
		border-color: #4a7dff;
	}

	.check-mark {
		font-size: 22rpx;
		color: #ffffff;
	}

	.picker-doc-name {
		flex: 1;
		min-width: 0;
		font-size: 26rpx;
		color: #333333;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.picker-foot {
		flex-shrink: 0;
		margin: 20rpx 32rpx 0;
		height: 84rpx;
		line-height: 84rpx;
		text-align: center;
		background: #4a7dff;
		border-radius: 42rpx;
		font-size: 28rpx;
		color: #ffffff;
	}
</style>
