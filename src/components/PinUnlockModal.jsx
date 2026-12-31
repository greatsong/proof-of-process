/** 평가하기 전에 선생님이 알려 준 PIN을 받는 창 */
import { useState } from 'react'
import './PinUnlockModal.css'

function PinUnlockModal({ onUnlock, onClose }) {
    const [pin, setPin] = useState('')
    const [message, setMessage] = useState('')
    const [isChecking, setIsChecking] = useState(false)

    const handleSubmit = async e => {
        e.preventDefault()
        if (!pin.trim() || isChecking) return
        setIsChecking(true)
        setMessage('')
        try {
            await onUnlock(pin.trim())
        } catch (error) {
            setMessage(error.message)
            setPin('')
            setIsChecking(false)
        }
    }

    return (
        <div className="pin-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="pin-modal-title"
            onKeyDown={e => e.key === 'Escape' && onClose()}>
            <div className="pin-modal">
                <h3 id="pin-modal-title">PIN을 입력해 주세요</h3>
                <p className="pin-modal-desc">선생님이 알려 준 PIN입니다. 한 번 넣으면 이 탭에서 4시간 동안 다시 묻지 않아요.</p>
                <form onSubmit={handleSubmit}>
                    <input
                        type="password"
                        className="input pin-modal-input"
                        aria-label="PIN"
                        value={pin}
                        onChange={e => setPin(e.target.value)}
                        autoFocus
                        autoComplete="off"
                    />
                    {message && <p className="pin-modal-error" role="alert">{message}</p>}
                    <div className="pin-modal-actions">
                        <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
                        <button type="submit" className="btn btn-primary" disabled={!pin.trim() || isChecking}>
                            {isChecking ? '확인 중...' : '확인'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default PinUnlockModal
