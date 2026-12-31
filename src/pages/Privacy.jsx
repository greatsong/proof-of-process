import PrivacyContent from '../components/PrivacyContent'
import '../components/PrivacyPolicy.css'

/** 심의 서류에 주소로 적을 수 있는 처리방침 페이지 (/privacy) */
function Privacy() {
    return (
        <div className="container privacy-page">
            <h1>개인정보 처리방침</h1>
            <PrivacyContent />
        </div>
    )
}

export default Privacy
