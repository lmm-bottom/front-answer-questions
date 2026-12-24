// 错题本相关接口
import { get, post, del } from '../utils/request.js'

// 收藏题目（需 token）
export function collect(data) {
	return post('/api/wrong-book/collect', data, { auth: true })
}

// 取消收藏（需 token）
export function removeCollect(id) {
	return del('/api/wrong-book/' + id, {}, { auth: true })
}

// 错题本分页列表（需 token，支持 keyword 模糊搜索题干/知识点）
export function listWrongBook({ keyword = '', page = 1, pageSize = 10 } = {}) {
	const data = { page, pageSize }
	if (keyword) data.keyword = keyword
	return get('/api/wrong-book/list', data, { auth: true, showLoading: false })
}

// 错题详情（需 token）
export function getWrongBookDetail(id) {
	return get('/api/wrong-book/' + id, {}, { auth: true })
}
