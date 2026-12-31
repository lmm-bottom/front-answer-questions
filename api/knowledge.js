// 知识库相关接口
import { BASE_URL } from '../utils/config.js'
import { getAccessToken } from '../utils/auth.js'
import { get, post, del, request } from '../utils/request.js'

// 上传资料（uni.uploadFile，带 token），返回 taskId 供 WebSocket 订阅解析进度
export function uploadKnowledge(filePath, originalName) {
	return new Promise((resolve, reject) => {
		const token = getAccessToken()
		uni.uploadFile({
			url: BASE_URL + '/api/knowledge/upload',
			filePath,
			name: 'file',
			// 小程序 multipart 默认 filename 是临时路径随机名，额外提交真实文件名
			formData: originalName ? { originalName } : {},
			header: token ? { Authorization: 'Bearer ' + token } : {},
			success: (res) => {
				let body = null
				try {
					body = JSON.parse(res.data)
				} catch (e) {
					reject({ message: '服务器响应异常' })
					return
				}
				if (body && body.code === 0) {
					resolve(body.data)
				} else {
					reject(body || { message: '上传失败' })
				}
			},
			fail: (err) => reject(err)
		})
	})
}

// 我的知识库列表（支持文件名模糊搜索）
export function listKnowledge(keyword = '') {
	const data = keyword ? { keyword } : {}
	return get('/api/knowledge/list', data, { auth: true, showLoading: false })
}

// 资料详情（含片段预览）
export function getKnowledgeDetail(id) {
	return get('/api/knowledge/' + id, {}, { auth: true, showLoading: false })
}

// 下载原始文件（配合 uni.openDocument 预览 PDF/Word/Excel）
export function downloadKnowledgeFile(id) {
	return new Promise((resolve, reject) => {
		const token = getAccessToken()
		uni.downloadFile({
			url: BASE_URL + '/api/knowledge/' + id + '/file',
			header: token ? { Authorization: 'Bearer ' + token } : {},
			success: (res) => {
				if (res.statusCode === 200 && res.tempFilePath) {
					resolve(res.tempFilePath)
				} else {
					reject({ message: '文件下载失败（' + res.statusCode + '）' })
				}
			},
			fail: (err) => reject(err)
		})
	})
}

// 文本预览（md/txt/csv 原文，其余格式解析文本）
export function getKnowledgeText(id) {
	return get('/api/knowledge/' + id + '/text', {}, { auth: true, showLoading: false })
}

// 重命名资料
export function renameKnowledge(id, fileName) {
	return request({
		url: '/api/knowledge/' + id + '/rename',
		method: 'PUT',
		data: { fileName },
		auth: true,
		showLoading: false
	})
}

// 知识库 RAG 问答：scope = ALL / DOCUMENT / DOCUMENTS
export function askKnowledge(payload) {
	return post('/api/knowledge/chat', payload, { auth: true, showLoading: false })
}

// 删除资料
export function deleteKnowledge(id) {
	return del('/api/knowledge/' + id, {}, { auth: true, showLoading: false })
}
