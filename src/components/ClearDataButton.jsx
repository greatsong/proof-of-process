import { clearAllStorage } from '../services/storage'

/** 이 브라우저에 남은 것을 모두 지운다. */
function ClearDataButton({ onCleared, className = 'btn btn-secondary btn-sm' }) {
    const handleClick = () => {
        if (!confirm('이 브라우저에 남은 점수 기록, 가져온 대화, PIN 확인을 모두 지울까요?\n되돌릴 수 없습니다.')) return
        const ok = clearAllStorage()
        onCleared?.()
        alert(ok ? '모두 지웠습니다.' : '일부를 지우지 못했습니다. 브라우저 설정에서 이 사이트의 데이터를 지워 주세요.')
    }
    return <button type="button" className={className} onClick={handleClick}>모두 지우기</button>
}

export default ClearDataButton
