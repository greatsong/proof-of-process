/** 참고 등급 (점수 → 등급) */
export const GRADE_THRESHOLDS = [
    { min: 95, grade: 'A+' },
    { min: 90, grade: 'A' },
    { min: 85, grade: 'B+' },
    { min: 80, grade: 'B' },
    { min: 75, grade: 'C+' },
    { min: 70, grade: 'C' },
    { min: 65, grade: 'D+' },
    { min: 60, grade: 'D' },
    { min: 0, grade: 'F' },
]

export function calculateGrade(score) {
    return GRADE_THRESHOLDS.find(t => score >= t.min)?.grade ?? 'F'
}
