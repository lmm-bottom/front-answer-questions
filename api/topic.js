// 热门闯关主题相关接口
import { get } from '../utils/request.js'

// 查询主题及其子考点列表（需 token）
export function getTopicDetail(code) {
	return get('/api/topics/' + code, {}, { auth: true })
}
