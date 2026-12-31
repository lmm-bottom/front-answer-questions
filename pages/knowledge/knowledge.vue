<template>
	<view class="page">
		<view class="header">
			<text class="title">我的知识库</text>
			<view class="header-actions">
				<view class="ask-btn" @click="openChat">
					<uni-icons type="chat" size="18" color="#4a7dff"></uni-icons>
					<text class="ask-text">AI 问答</text>
				</view>
				<view class="upload-btn" @click="upload">
					<uni-icons type="plusempty" size="18" color="#4a7dff"></uni-icons>
					<text class="upload-text">上传</text>
				</view>
			</view>
		</view>

		<!-- 搜索栏：点击搜索或回车才请求接口 -->
		<view class="search-bar">
			<view class="search-input-wrap">
				<uni-icons type="search" size="18" color="#999999"></uni-icons>
				<input
					class="search-input"
					v-model="keywordInput"
					type="text"
					placeholder="搜索资料名称"
					placeholder-class="placeholder"
					confirm-type="search"
					@confirm="doSearch"
				/>
				<uni-icons v-if="keywordInput" type="clear" size="16" color="#cccccc" @click="clearSearch"></uni-icons>
			</view>
			<text class="search-btn" @click="doSearch">搜索</text>
		</view>

		<!-- WebSocket 实时解析进度面板 -->
		<view v-if="taskList.length" class="task-panel">
			<view class="task-panel-head">
				<text class="task-panel-title">解析任务</text>
				<text class="task-panel-tip">实时同步中</text>
			</view>
			<view class="task-item" v-for="task in taskList" :key="task.taskId">
				<view class="task-row">
					<text class="task-name">{{ task.fileName }}</text>
					<text class="task-status" :class="task.status.toLowerCase()">{{ taskStatusText(task) }}</text>
				</view>
				<view class="progress-track" v-if="task.status === 'PARSING'">
					<view class="progress-fill" :style="{ width: (task.progress || 0) + '%' }"></view>
				</view>
				<text class="task-message">{{ task.message }}</text>
			</view>
		</view>

		<!-- 资料列表 -->
		<view v-if="docs.length" class="doc-list">
			<view class="doc-card" v-for="doc in docs" :key="doc.id">
				<view class="doc-main">
					<view class="file-icon" :class="doc.fileType">
						<text class="file-ext">{{ doc.fileType.toUpperCase() }}</text>
					</view>
					<view class="doc-info" @click="previewDoc(doc)">
						<text class="doc-name">{{ doc.fileName }}</text>
						<text class="doc-meta" :class="doc.status.toLowerCase()">{{ docStatusText(doc) }}</text>
						<text class="doc-time">{{ formatTime(doc.createTime) }} · {{ formatSize(doc.fileSize) }}</text>
					</view>
					<uni-icons type="trash" size="20" color="#bbbbbb" @click="confirmDelete(doc)"></uni-icons>
				</view>
				<view class="doc-actions">
					<text class="action-link" @click="previewDoc(doc)">预览文件</text>
					<text v-if="doc.status === 'PARSING'" class="action-link" @click="watchTask(doc)">查看解析进度</text>
					<text v-else-if="doc.status === 'FAILED'" class="action-link" @click="showError(doc)">查看失败原因</text>
					<view v-else class="quiz-btn" @click="startQuiz(doc)">
						<uni-icons type="paperplane" size="16" color="#ffffff"></uni-icons>
						<text class="quiz-btn-text">用此资料出题</text>
					</view>
				</view>
			</view>
			<text class="list-end">— 共 {{ docs.length }} 份资料 —</text>
		</view>

		<!-- 空态 -->
		<view v-else-if="!loading" class="empty">
			<view class="empty-icon">
				<uni-icons type="folder" size="48" color="#4a7dff"></uni-icons>
			</view>
			<text class="empty-title">{{ keyword ? '没有找到匹配的资料' : '还没有资料' }}</text>
			<text class="empty-desc">上传资料后，AI 会基于你的私有文档生成题目</text>
			<text class="empty-formats">支持 PDF / DOCX / XLSX / XLS / CSV / MD / TXT，单文件不超过 20MB</text>
			<button class="btn" @click="upload">上传资料</button>
		</view>

		<view class="footer-note">上传资料后，AI 会基于你的私有文档生成题目</view>
	</view>
</template>

<script>
	import { BASE_URL, WS_BASE_URL } from '../../utils/config.js'
	import { getAccessToken } from '../../utils/auth.js'
	import { uploadKnowledge, listKnowledge, deleteKnowledge, downloadKnowledgeFile } from '../../api/knowledge.js'

	export default {
		data() {
			return {
				docs: [],
				keywordInput: '',
				keyword: '',
				loading: false,
				taskList: [],
				socketTask: null,
				socketOpen: false,
				socketConnecting: false,
				pendingSubscriptions: [],
				reconnectTimer: null,
				socketConnectTimer: null,
				pollTimer: null,
				lastListLoadAt: 0,
				choosingFile: false,
				pageUnloaded: false
			}
		},

		onLoad() {
			this.loadList()
		},

		onShow() {
			// 系统文件选择框关闭（含点取消）会触发 onShow，此时不需要刷新列表
			if (this.choosingFile) return
			// onLoad 紧接 onShow 时会重复触发，1.5 秒内跳过
			if (Date.now() - this.lastListLoadAt < 1500) return
			this.loadList()
		},

		onUnload() {
			this.pageUnloaded = true
			if (this.reconnectTimer) {
				clearTimeout(this.reconnectTimer)
				this.reconnectTimer = null
			}
			if (this.pollTimer) {
				clearInterval(this.pollTimer)
				this.pollTimer = null
			}
			this.closeSocket()
		},

		methods: {
			// ---------- 列表 ----------
			async loadList() {
				this.lastListLoadAt = Date.now()
				this.loading = true
				try {
					const list = await listKnowledge(this.keyword)
					this.docs = list || []
					// 以服务端列表为准同步任务面板：已完成/已删除的移除，解析中的更新真实进度并重连订阅
					const parsingIds = []
					this.docs.forEach(d => {
						if (d.status === 'PARSING') {
							parsingIds.push(d.taskId)
							const existing = this.taskList.find(t => t.taskId === d.taskId)
							this.upsertTask({
								taskId: d.taskId,
								documentId: d.id,
								fileName: d.fileName,
								status: 'PARSING',
								progress: Math.max(d.progress || 0, (existing && existing.progress) || 0),
								message: (existing && existing.message) || '正在解析文档'
							})
							this.ensureSocket(d.taskId)
						} else {
							this.taskList = this.taskList.filter(t => t.taskId !== d.taskId)
						}
					})
					this.taskList = this.taskList.filter(t => parsingIds.includes(t.taskId))
					this.syncPolling()
				} catch (e) {
					console.error('加载知识库失败', e)
				} finally {
					this.loading = false
				}
			},

			// 轮询兜底：WebSocket 断连或消息丢失时，仍能及时同步最终解析状态
			syncPolling() {
				const hasParsing = this.taskList.some(t => t.status === 'PARSING')
					|| this.docs.some(d => d.status === 'PARSING')
				if (hasParsing && !this.pollTimer) {
					this.pollTimer = setInterval(() => this.loadList(), 2000)
				} else if (!hasParsing && this.pollTimer) {
					clearInterval(this.pollTimer)
					this.pollTimer = null
				}
			},

			doSearch() {
				this.keyword = this.keywordInput.trim()
				this.loadList()
			},

			clearSearch() {
				this.keywordInput = ''
				this.keyword = ''
				this.loadList()
			},

			// ---------- 上传 ----------
			upload() {
				if (this.choosingFile) return
				this.choosingFile = true
				uni.chooseMessageFile({
					count: 1,
					type: 'file',
					extension: ['pdf', 'docx', 'md', 'txt', 'xlsx', 'xls', 'csv'],
					fail: () => {},
					complete: () => {
						// 延迟释放，确保选文件弹窗关闭触发的 onShow 已被拦截
						setTimeout(() => {
							this.choosingFile = false
						}, 1000)
					},
					success: async (res) => {
						const file = res.tempFiles && res.tempFiles[0]
						if (!file) return
						if (file.size > 20 * 1024 * 1024) {
							uni.showToast({ title: '文件不能超过 20MB', icon: 'none' })
							return
						}
						uni.showLoading({ title: '上传中...', mask: true })
						try {
							const uploadRes = await uploadKnowledge(file.path, file.name)
							uni.hideLoading()
							this.upsertTask({
								taskId: uploadRes.taskId,
								documentId: uploadRes.documentId,
								fileName: uploadRes.fileName,
								status: uploadRes.status,
								progress: uploadRes.progress || 0,
								message: '已上传，等待解析'
							})
							// 按流程：上传拿到 taskId 后，建立 WebSocket 并订阅该任务
							this.ensureSocket(uploadRes.taskId)
							this.loadList()
						} catch (e) {
							uni.hideLoading()
							uni.showToast({ title: (e && e.message) || '上传失败', icon: 'none' })
						}
					}
				})
			},

			// ---------- WebSocket：单条 SocketTask 管理，建立连接 → 订阅 taskId → 实时接收进度 ----------
			// 微信小程序限制同时最多 2 个 socket，这里严格保证业务侧任意时刻最多 1 条连接
			ensureSocket(taskId) {
				if (!taskId) return
				if (this.socketOpen && this.socketTask) {
					this.sendSubscribe(taskId)
					return
				}
				if (!this.pendingSubscriptions.includes(taskId)) {
					this.pendingSubscriptions.push(taskId)
				}
				if (this.socketTask) return
				this.connectSocket()
			},

			connectSocket() {
				if (this.socketTask || this.pageUnloaded) return
				this.socketConnecting = true
				const token = getAccessToken() || ''
				const task = uni.connectSocket({
					url: WS_BASE_URL + '/ws/knowledge/progress?token=' + encodeURIComponent(token),
					fail: () => {
						if (this.socketTask && this.socketTask !== task) return
						this.closeSocket()
						this.scheduleReconnect()
					}
				})
				// 用实例级回调，避免全局 uni.onSocket* 重复注册、串扰
				this.socketTask = task

				task.onOpen(() => {
					if (this.socketTask !== task) return
					if (this.socketConnectTimer) {
						clearTimeout(this.socketConnectTimer)
						this.socketConnectTimer = null
					}
					this.socketOpen = true
					this.socketConnecting = false
					const pending = [...this.pendingSubscriptions]
					this.pendingSubscriptions = []
					pending.forEach(id => this.sendSubscribe(id))
				})

				task.onMessage((res) => {
					if (this.socketTask !== task) return
					let msg
					try {
						msg = JSON.parse(res.data)
					} catch (e) {
						return
					}
					this.handleSocketMessage(msg)
				})

				task.onClose(() => {
					if (this.socketTask !== task) return
					this.socketTask = null
					this.socketOpen = false
					this.socketConnecting = false
					if (this.socketConnectTimer) {
						clearTimeout(this.socketConnectTimer)
						this.socketConnectTimer = null
					}
					this.scheduleReconnect()
				})

				task.onError(() => {
					if (this.socketTask !== task) return
					this.closeSocket()
					this.scheduleReconnect()
				})

				// 连接超时兜底：先关闭挂起的旧连接再重连，避免叠加多个 socket
				if (this.socketConnectTimer) clearTimeout(this.socketConnectTimer)
				this.socketConnectTimer = setTimeout(() => {
					this.socketConnectTimer = null
					if (this.socketTask !== task || this.socketOpen) return
					this.closeSocket()
					this.scheduleReconnect()
				}, 5000)
			},

			closeSocket() {
				const task = this.socketTask
				this.socketTask = null
				this.socketOpen = false
				this.socketConnecting = false
				if (this.socketConnectTimer) {
					clearTimeout(this.socketConnectTimer)
					this.socketConnectTimer = null
				}
				if (task) {
					try {
						task.close({})
					} catch (e) {}
				}
			},

			sendSubscribe(taskId) {
				if (!this.socketOpen || !this.socketTask || !taskId) return
				this.socketTask.send({
					data: JSON.stringify({ type: 'subscribe', taskId }),
					fail: () => {}
				})
			},

			scheduleReconnect() {
				if (this.pageUnloaded || this.socketTask || this.reconnectTimer) return
				const hasRunning = this.taskList.some(t => t.status === 'PARSING')
				if (!hasRunning) return
				this.reconnectTimer = setTimeout(() => {
					this.reconnectTimer = null
					if (this.pageUnloaded || this.socketTask) return
					const runningIds = this.taskList.filter(t => t.status === 'PARSING').map(t => t.taskId)
					runningIds.forEach(id => {
						if (!this.pendingSubscriptions.includes(id)) this.pendingSubscriptions.push(id)
					})
					if (runningIds.length) this.connectSocket()
				}, 2000)
			},

			handleSocketMessage(msg) {
				if (msg.type === 'pong') return
				if (msg.type === 'error' && !msg.taskId) {
					uni.showToast({ title: msg.message || '订阅失败', icon: 'none' })
					return
				}
				const taskId = msg.taskId
				if (!taskId) return
				const existing = this.taskList.find(t => t.taskId === taskId)
				this.upsertTask({
					taskId,
					documentId: msg.documentId || (existing && existing.documentId),
					fileName: (msg.document && msg.document.fileName) || (existing && existing.fileName) || '资料',
					status: msg.status || 'PARSING',
					progress: msg.progress !== undefined ? msg.progress : (existing && existing.progress) || 0,
					message: msg.message || ''
				})
				if (msg.type === 'done') {
					uni.showToast({ title: '解析完成，可以出题啦', icon: 'success' })
					this.taskList = this.taskList.filter(t => t.taskId !== taskId)
					this.loadList()
				} else if (msg.type === 'error') {
					uni.showToast({ title: '解析失败', icon: 'none' })
					this.loadList()
				}
			},

			upsertTask(task) {
				const idx = this.taskList.findIndex(t => t.taskId === task.taskId)
				if (idx >= 0) {
					this.$set(this.taskList, idx, Object.assign({}, this.taskList[idx], task))
				} else {
					this.taskList.push(task)
				}
			},

			watchTask(doc) {
				this.upsertTask({
					taskId: doc.taskId,
					documentId: doc.id,
					fileName: doc.fileName,
					status: doc.status,
					progress: doc.progress || 0,
					message: '正在解析文档'
				})
				this.ensureSocket(doc.taskId)
			},

			// ---------- 操作 ----------
			openChat() {
				uni.navigateTo({ url: '/pages/knowledge/chat' })
			},

			async previewDoc(doc) {
				const ext = (doc.fileType || '').toLowerCase()
				// 微信原生支持预览 PDF / Word / Excel，先下载原文件再用内置文档查看器打开
				if (['pdf', 'docx', 'xlsx', 'xls'].includes(ext)) {
					uni.showLoading({ title: '加载文件中...', mask: true })
					try {
						const filePath = await downloadKnowledgeFile(doc.id)
						uni.hideLoading()
						uni.openDocument({
							filePath,
							fileType: ext,
							showMenu: false,
							fail: () => {
								uni.showToast({ title: '当前环境不支持原格式，已切换文本预览', icon: 'none' })
								this.openTextPreview(doc)
							}
						})
					} catch (e) {
						uni.hideLoading()
						uni.showToast({ title: (e && e.message) || '预览失败', icon: 'none' })
					}
				} else {
					// md / txt / csv：用文本页展示原文，避免格式丢失
					this.openTextPreview(doc)
				}
			},

			openTextPreview(doc) {
				uni.navigateTo({ url: '/pages/knowledge/preview?id=' + doc.id })
			},

			startQuiz(doc) {
				uni.setStorageSync('pendingKnowledgeDoc', {
					id: doc.id,
					fileName: doc.fileName
				})
				uni.switchTab({ url: '/pages/challenge/challenge' })
			},

			confirmDelete(doc) {
				uni.showModal({
					title: '删除资料',
					content: '确定删除「' + doc.fileName + '」吗？删除后无法恢复。',
					success: async (res) => {
						if (!res.confirm) return
						try {
							await deleteKnowledge(doc.id)
							uni.showToast({ title: '已删除', icon: 'success' })
							this.loadList()
						} catch (e) {
							// 错误提示已由请求封装给出
						}
					}
				})
			},

			showError(doc) {
				uni.showModal({
					title: '解析失败原因',
					content: doc.errorMessage || '未知错误，请重新上传',
					showCancel: false
				})
			},

			// ---------- 文案与格式化 ----------
			taskStatusText(task) {
				if (task.status === 'READY') return '已完成'
				if (task.status === 'FAILED') return '失败'
				return '解析中 ' + (task.progress || 0) + '%'
			},

			docStatusText(doc) {
				if (doc.status === 'READY') {
					const count = doc.pageCount || 1
					const words = doc.wordCount || 0
					const unit = doc.fileType === 'xlsx' || doc.fileType === 'xls' ? ' 个工作表'
						: (doc.fileType === 'csv' ? ' 行' : ' 页')
					return '已解析 · ' + count + unit + ' · ' + words + ' 字'
				}
				if (doc.status === 'FAILED') return '解析失败'
				return '解析中... ' + (doc.progress || 0) + '%'
			},

			formatTime(time) {
				if (!time) return ''
				const m = String(time).match(/^(\d{4})-(\d{2})-(\d{2})/)
				if (m) return m[1] + '-' + m[2] + '-' + m[3]
				const d = new Date(String(time).replace(/-/g, '/'))
				if (isNaN(d.getTime())) return ''
				const pad = n => n < 10 ? '0' + n : n
				return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
			},

			formatSize(size) {
				if (!size) return '0 KB'
				if (size < 1024 * 1024) return Math.max(1, Math.round(size / 1024)) + ' KB'
				return (size / 1024 / 1024).toFixed(1) + ' MB'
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

	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 24rpx 32rpx;
		background: #ffffff;
	}

	.title {
		font-size: 34rpx;
		font-weight: bold;
		color: #333333;
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.ask-btn,
	.upload-btn {
		display: flex;
		align-items: center;
		padding: 10rpx 20rpx;
		background: #eef2ff;
		border-radius: 32rpx;
	}

	.ask-text,
	.upload-text {
		margin-left: 6rpx;
		font-size: 24rpx;
		color: #4a7dff;
	}

	.search-bar {
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 20rpx 32rpx;
		background: #ffffff;
		border-top: 1rpx solid #f0f0f0;
	}

	.search-input-wrap {
		flex: 1;
		display: flex;
		align-items: center;
		height: 68rpx;
		padding: 0 20rpx;
		background: #f5f6f8;
		border-radius: 34rpx;
	}

	.search-input {
		flex: 1;
		margin: 0 12rpx;
		font-size: 26rpx;
		color: #333333;
	}

	.placeholder {
		color: #b0b0b0;
	}

	.search-btn {
		font-size: 28rpx;
		color: #4a7dff;
		padding: 10rpx 6rpx;
	}

	.task-panel {
		margin: 24rpx 32rpx;
		padding: 24rpx;
		background: #ffffff;
		border-radius: 20rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.03);
	}

	.task-panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16rpx;
	}

	.task-panel-title {
		font-size: 28rpx;
		font-weight: bold;
		color: #333333;
	}

	.task-panel-tip {
		font-size: 22rpx;
		color: #4a7dff;
	}

	.task-item {
		padding: 16rpx 0;
		border-top: 1rpx solid #f2f3f5;
	}

	.task-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.task-name {
		flex: 1;
		font-size: 26rpx;
		color: #333333;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.task-status {
		margin-left: 16rpx;
		font-size: 24rpx;
		color: #4a7dff;
	}

	.task-status.ready {
		color: #07c160;
	}

	.task-status.failed {
		color: #e64340;
	}

	.progress-track {
		height: 12rpx;
		margin: 16rpx 0 10rpx;
		background: #eef2ff;
		border-radius: 6rpx;
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		background: #4a7dff;
		border-radius: 6rpx;
		transition: width 0.25s ease;
	}

	.task-message {
		display: block;
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #999999;
	}

	.doc-list {
		padding: 24rpx 32rpx;
	}

	.doc-card {
		margin-bottom: 20rpx;
		padding: 26rpx;
		background: #ffffff;
		border-radius: 20rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.03);
	}

	.doc-main {
		display: flex;
		align-items: center;
	}

	.file-icon {
		width: 76rpx;
		height: 76rpx;
		border-radius: 16rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #eef2ff;
		margin-right: 20rpx;
	}

	.file-icon.pdf {
		background: #fff0f0;
	}

	.file-icon.docx {
		background: #eaf3ff;
	}

	.file-icon.xlsx,
	.file-icon.xls,
	.file-icon.csv {
		background: #eafaf0;
	}

	.file-ext {
		font-size: 22rpx;
		font-weight: bold;
		color: #4a7dff;
	}

	.file-icon.pdf .file-ext {
		color: #e64340;
	}

	.file-icon.xlsx .file-ext,
	.file-icon.xls .file-ext,
	.file-icon.csv .file-ext {
		color: #07c160;
	}

	.doc-info {
		flex: 1;
		min-width: 0;
	}

	.doc-name {
		display: block;
		font-size: 30rpx;
		font-weight: 600;
		color: #333333;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.doc-meta {
		display: block;
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #07c160;
	}

	.doc-meta.parsing {
		color: #4a7dff;
	}

	.doc-meta.failed {
		color: #e64340;
	}

	.doc-time {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #aaaaaa;
	}

	.doc-actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 22rpx;
		padding-top: 20rpx;
		border-top: 1rpx solid #f2f3f5;
	}

	.action-link {
		font-size: 26rpx;
		color: #4a7dff;
	}

	.quiz-btn {
		display: flex;
		align-items: center;
		padding: 12rpx 28rpx;
		background: #4a7dff;
		border-radius: 32rpx;
	}

	.quiz-btn-text {
		margin-left: 8rpx;
		font-size: 24rpx;
		color: #ffffff;
	}

	.list-end {
		display: block;
		text-align: center;
		font-size: 22rpx;
		color: #bbbbbb;
		padding: 12rpx 0;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 140rpx;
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

	.empty-formats {
		margin-top: 12rpx;
		font-size: 22rpx;
		color: #bbbbbb;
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

	.footer-note {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 24rpx;
		text-align: center;
		font-size: 22rpx;
		color: #bbbbbb;
	}
</style>
