import { useEffect, useRef } from 'react'
import PrivacyContent from './PrivacyContent'
import './PrivacyPolicy.css'

/** 처리방침 창. 붙여 넣던 글을 잃지 않도록 페이지를 옮기지 않고 연다. */
function PrivacyPolicy({ onClose, onCleared }) {
    const closeRef = useRef(null)
    useEffect(() => {
        const handleKeyDown = e => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', handleKeyDown)
        document.body.style.overflow = 'hidden'
        closeRef.current?.focus()
        return () => {
            document.removeEventListener('keydown', handleKeyDown)
            document.body.style.overflow = ''
        }
    }, [onClose])

    return (
        <div className="privacy-modal-overlay" onClick={onClose}>
            <div className="privacy-modal" role="dialog" aria-modal="true" aria-labelledby="privacy-title" onClick={e => e.stopPropagation()}>
                <div className="privacy-modal-header">
                    <h2 id="privacy-title">개인정보 처리방침</h2>
                    <button type="button" ref={closeRef} className="privacy-modal-close" onClick={onClose} aria-label="닫기">&times;</button>
                </div>
                <div className="privacy-modal-body"><PrivacyContent onCleared={onCleared} /></div>
            </div>
        </div>
    )
}

export default PrivacyPolicy
