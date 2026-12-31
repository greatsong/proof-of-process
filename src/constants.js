/**
 * 화면 공통 상수
 */

// 등급 색상
export const GRADE_COLORS = {
    'A+': { color: 'var(--color-success-500)', glow: 'rgba(16, 185, 129, 0.3)' },
    'A':  { color: 'var(--color-success-500)', glow: 'rgba(16, 185, 129, 0.3)' },
    'B+': { color: 'var(--color-primary-500)', glow: 'rgba(255, 138, 61, 0.3)' },
    'B':  { color: 'var(--color-primary-500)', glow: 'rgba(255, 138, 61, 0.3)' },
    'C+': { color: 'var(--color-warning-500)', glow: 'rgba(245, 158, 11, 0.3)' },
    'C':  { color: 'var(--color-warning-500)', glow: 'rgba(245, 158, 11, 0.3)' },
}
export const GRADE_COLOR_DEFAULT = { color: 'var(--color-error-500)', glow: 'rgba(239, 68, 68, 0.3)' }

export function getGradeColor(grade) {
    return GRADE_COLORS[grade] || GRADE_COLOR_DEFAULT
}

// 등급 기준은 서버와 함께 쓴다.
export { GRADE_THRESHOLDS, calculateGrade } from '../shared/grade.js'
