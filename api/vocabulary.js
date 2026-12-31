// 雅思词汇学习相关接口
import { get, post } from '../utils/request.js'

// 词汇主页统计与分类入口
export function getVocabularyOverview() {
	return get('/api/vocabulary/overview', {}, { auth: true })
}

// 按分类随机取学习单词（每日 10 个新词）
export function getStudyWords(categoryCode, mode = 'daily', limit = 10) {
	return get('/api/vocabulary/study', { categoryCode, mode, limit }, { auth: true })
}

// 标记掌握程度：1 不认识 / 2 模糊 / 3 认识
export function markWord(vocabularyId, status) {
	return post('/api/vocabulary/mark', { vocabularyId, status }, { auth: true })
}

// AI 生成四种题型闯关题（默认 10 题）
export function generateVocabularyQuiz(categoryCode = 'high_frequency', count = 10) {
	return post('/api/vocabulary/quiz/generate', { categoryCode, count }, { auth: true })
}

// 提交闯关判题
export function submitVocabularyQuiz(sessionId, answers) {
	return post('/api/vocabulary/quiz/submit', { sessionId, answers }, { auth: true })
}

// 已学单词列表
export function getLearnedWords() {
	return get('/api/vocabulary/learned-words', {}, { auth: true })
}

// 单词详情（含个人掌握状态）
export function getWordDetail(vocabularyId) {
	return get('/api/vocabulary/words/' + vocabularyId, {}, { auth: true })
}

// 错词本列表
export function getWrongWords() {
	return get('/api/vocabulary/wrong-words', {}, { auth: true })
}

// 掌握情况统计
export function getVocabularyMastery() {
	return get('/api/vocabulary/mastery', {}, { auth: true })
}

// 导入 CSV 词库（后续补充词汇）
export function importVocabulary(csv) {
	return post('/api/vocabulary/import', { csv }, { auth: true })
}
