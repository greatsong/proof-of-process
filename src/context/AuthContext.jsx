import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { loginAdmin } from '../services/api'

const AuthContext = createContext()

/** 관리자 로그인. 비밀번호는 서버가 확인하고, 토큰은 메모리에만 둔다. */
export function AuthProvider({ children }) {
    const [adminToken, setAdminToken] = useState(null)

    const login = useCallback(async password => {
        const { token } = await loginAdmin(password)
        setAdminToken(token)
    }, [])
    const logout = useCallback(() => setAdminToken(null), [])

    const value = useMemo(() => ({ adminToken, login, logout }), [adminToken, login, logout])
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (!context) throw new Error('useAuth must be used within AuthProvider')
    return context
}
