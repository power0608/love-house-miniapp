import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { api } from '@/services/api'
import type { UserInfo } from '@/types'

interface UserContextValue {
  /** 当前登录用户（含伴侣信息），null 表示未加载完成 */
  user: UserInfo | null
  /** 是否正在加载 */
  loading: boolean
  /** 重新拉取用户信息 */
  refreshUser: () => Promise<void>
  /** 本地更新用户信息（如改昵称、绑定成功后） */
  setUser: (user: UserInfo) => void
}

const UserContext = createContext<UserContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  setUser: () => {}
})

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      setLoading(true)
      const info = await api.login()
      console.log('[User] 登录成功, openid:', info.openid)
      setUser(info)
    } catch (err) {
      console.error('[User] 登录失败:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  return (
    <UserContext.Provider value={{ user, loading, refreshUser, setUser }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser(): UserContextValue {
  return useContext(UserContext)
}
