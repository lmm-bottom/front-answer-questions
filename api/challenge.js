// 闯关相关接口
import { post, get } from '../utils/request.js'

// 生成题目（需 token）
export function generateQuestions(data) {
	return post('/api/challenge/generate', data, { auth: true })
}

// 批量提交全部答案判题（需 token）
export function submitAll(data) {
	return post('/api/challenge/submit-all', data, { auth: true })
}

// 保存闯关报告（需 token）
export function saveRecord(data) {
	return post('/api/challenge/record', data, { auth: true })
}

// 查询答题报告列表（需 token）
export function listRecords() {
	return get('/api/challenge/records', {}, { auth: true })
}

// 查询答题报告详情（需 token）
export function getRecordDetail(id) {
	return get('/api/challenge/records/' + id, {}, { auth: true })
}
