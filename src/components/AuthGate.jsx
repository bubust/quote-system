import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// 登入才能用：資料表開了 RLS，只有登入的使用者（authenticated）能讀寫。
// 帳號在 Supabase Dashboard > Authentication > Users 建立，並關掉「Allow new users to sign up」。
export default function AuthGate({ children }) {
  const configured = Boolean(import.meta.env.VITE_SUPABASE_URL)
  const [session, setSession] = useState(undefined) // undefined = 還在確認
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!configured) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [configured])

  if (!configured) return children // 沒設定 Supabase（本機模式）：照舊

  if (session === undefined) {
    return <div className="flex items-center justify-center min-h-screen text-gray-500">載入中…</div>
  }

  if (!session) {
    const signIn = async (e) => {
      e.preventDefault()
      setBusy(true)
      setError('')
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) setError(error.message === 'Invalid login credentials' ? '帳號或密碼不對' : error.message)
      setBusy(false)
    }
    return (
      <div className="flex items-center justify-center min-h-screen">
        <form onSubmit={signIn} className="bg-white shadow rounded-lg p-6 w-80 space-y-3">
          <h1 className="text-lg font-bold text-center">工程報價系統</h1>
          <input type="email" required autoComplete="username" placeholder="Email"
            className="w-full border rounded px-3 py-2" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" required autoComplete="current-password" placeholder="密碼"
            className="w-full border rounded px-3 py-2" value={password} onChange={e => setPassword(e.target.value)} />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button type="submit" disabled={busy}
            className="w-full bg-blue-700 text-white rounded py-2 disabled:opacity-50">
            {busy ? '登入中…' : '登入'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <>
      {children}
      <button onClick={() => supabase.auth.signOut()} title={session.user?.email || ''}
        className="fixed bottom-3 left-3 z-50 text-xs bg-white border rounded px-2 py-1 shadow text-gray-600 print:hidden">
        登出
      </button>
    </>
  )
}
