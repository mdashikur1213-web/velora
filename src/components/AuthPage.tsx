import { useEffect, useState } from 'react'
import { ArrowDownLeft, CheckCircle2, Eye, EyeOff, Plus, ShieldCheck, Wallet } from 'lucide-react'
import { supabase } from '../supabase'

type AuthValues = { email: string; password: string }
type SignupValues = { name: string; email: string; password: string; confirm: string }
const REMEMBER_KEY = 'velora-auth-remember-email'

export default function AuthPage() {
  const [flipped, setFlipped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [login, setLogin] = useState<AuthValues>({ email: '', password: '' })
  const [signup, setSignup] = useState<SignupValues>({ name: '', email: '', password: '', confirm: '' })
  const [remember, setRemember] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [signupError, setSignupError] = useState('')
  const [notice, setNotice] = useState('')
  const [createdEmail, setCreatedEmail] = useState('')
  const [success, setSuccess] = useState(false)
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [showSignupPassword, setShowSignupPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY)
    if (saved) {
      setLogin(v => ({ ...v, email: saved }))
      setRemember(true)
    }
  }, [])

  function switchFace(next: boolean) {
    setLoginError('')
    setSignupError('')
    setNotice('')
    setFlipped(next)
  }

  async function submitLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!supabase || busy) return
    setLoginError('')
    setNotice('')
    const email = login.email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginError('Enter a valid email address.')
      return
    }
    if (!login.password) {
      setLoginError('Enter your password.')
      return
    }
    if (remember) localStorage.setItem(REMEMBER_KEY, email)
    else localStorage.removeItem(REMEMBER_KEY)
    setBusy(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password: login.password })
      if (error) setLoginError(error.message)
    } catch {
      setLoginError('Unable to log in right now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function submitSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!supabase || busy) return
    setSignupError('')
    setNotice('')
    const name = signup.name.trim()
    const email = signup.email.trim()
    if (!name) return setSignupError('Enter your full name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setSignupError('Enter a valid email address.')
    if (signup.password.length < 8) return setSignupError('Use at least 8 characters for your password.')
    if (signup.confirm !== signup.password) return setSignupError('Passwords do not match.')
    setBusy(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: signup.password,
        options: { data: { full_name: name, preferred_payment_method: 'bkash' } },
      })
      if (error) {
        const message = error.message.toLowerCase()
        setSignupError(message.includes('already') || message.includes('exists') || message.includes('registered')
          ? 'This email is already registered. Please log in instead.'
          : error.message)
      } else if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setSignupError('This email is already registered. Please log in instead.')
      } else {
        setCreatedEmail(email)
        setSuccess(true)
        setSignup({ name: '', email: '', password: '', confirm: '' })
      }
    } catch {
      setSignupError('Unable to create your account right now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function forgotPassword() {
    if (!supabase) return
    const email = login.email.trim()
    setLoginError('')
    setNotice('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginError('Enter your email address first, then tap Forgot Password.')
      return
    }
    setBusy(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
      if (error) setLoginError(error.message)
      else setNotice('If that email has an account, a password reset link is on its way.')
    } finally {
      setBusy(false)
    }
  }

  async function resendVerification() {
    if (!supabase || busy) return
    setBusy(true)
    setLoginError('')
    setNotice('')
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: createdEmail })
      if (error) setLoginError(error.message)
      else setNotice('Verification email sent again. Please check your inbox.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="velora-auth">
      <AuthColorInteraction />
      <div className="velora-auth-orb velora-auth-orb-one" aria-hidden="true" />
      <div className="velora-auth-orb velora-auth-orb-two" aria-hidden="true" />
      <div className="velora-auth-orb velora-auth-orb-three" aria-hidden="true" />
      <div className="velora-auth-brand"><span className="velora-auth-brand-icon"><Wallet size={23} /></span><span>VELORA</span></div>

      {success ? (
        <section className="velora-auth-success">
          <div className="velora-auth-success-icon"><CheckCircle2 size={38} /></div>
          <p className="velora-auth-kicker">WELCOME TO VELORA</p>
          <h1>Account Created!</h1>
          <p className="velora-auth-subtitle">Your account has been created successfully.</p>
          <div className="velora-auth-email"><span>Verification email sent to</span><strong>{createdEmail}</strong></div>
          <p className="velora-auth-copy">Please check your inbox and click the verification link to activate your account. If you don't see it, check your spam folder.</p>
          <button type="button" className="velora-auth-primary" onClick={() => { setSuccess(false); switchFace(false); setNotice('Please verify your email before logging in.') }}>GO TO LOGIN <ArrowDownLeft size={18} /></button>
          <button type="button" className="velora-auth-resend" disabled={busy} onClick={resendVerification}>{busy ? 'SENDING…' : 'Resend verification email'}</button>
          {loginError && <p className="velora-auth-alert error" role="alert">{loginError}</p>}
          {notice && <p className="velora-auth-alert success" role="status">{notice}</p>}
        </section>
      ) : (
        <div className="velora-auth-wrapper">
          <div className={`velora-auth-card${flipped ? ' flipped' : ''}`}>
            <section className="velora-auth-panel velora-auth-login" aria-hidden={flipped} inert={flipped || undefined}>
              <div className="velora-auth-logo"><ShieldCheck size={28} /></div>
              <h1>Welcome back</h1>
              <p className="velora-auth-subtitle">Log in to continue your savings journey</p>
              <form onSubmit={submitLogin} noValidate>
                <AuthField label="Email address" type="email" value={login.email} autoComplete="username" onChange={v => setLogin(s => ({ ...s, email: v }))} />
                <AuthField label="Password" type="password" value={login.password} autoComplete="current-password" visible={showLoginPassword} onToggle={() => setShowLoginPassword(v => !v)} onChange={v => setLogin(s => ({ ...s, password: v }))} />
                <div className="velora-auth-options">
                  <label><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember me</label>
                  <button type="button" onClick={forgotPassword} disabled={busy}>Forgot Password?</button>
                </div>
                {loginError && <p className="velora-auth-alert error" role="alert">{loginError}</p>}
                {notice && <p className="velora-auth-alert success" role="status">{notice}</p>}
                <button type="submit" className="velora-auth-primary" disabled={busy}>{busy ? 'PLEASE WAIT…' : 'LOGIN'}</button>
              </form>
              <div className="velora-auth-switch"><span>Don’t have an account?</span><button type="button" className="velora-auth-switch-circle" onClick={() => switchFace(true)} aria-label="Open sign up"><Plus size={20} /></button></div>
            </section>

            <section className="velora-auth-panel velora-auth-signup" aria-hidden={!flipped} inert={!flipped || undefined}>
              <div className="velora-auth-logo"><ShieldCheck size={28} /></div>
              <h1>Create account</h1>
              <p className="velora-auth-subtitle">Plan your goals and track every bit you save</p>
              <form onSubmit={submitSignup} noValidate>
                <AuthField label="Full name" value={signup.name} autoComplete="name" onChange={v => setSignup(s => ({ ...s, name: v }))} />
                <AuthField label="Email address" type="email" value={signup.email} autoComplete="email" onChange={v => setSignup(s => ({ ...s, email: v }))} />
                <AuthField label="Password" type="password" value={signup.password} autoComplete="new-password" visible={showSignupPassword} onToggle={() => setShowSignupPassword(v => !v)} onChange={v => setSignup(s => ({ ...s, password: v }))} />
                <AuthField label="Confirm password" type="password" value={signup.confirm} autoComplete="new-password" visible={showConfirmPassword} onToggle={() => setShowConfirmPassword(v => !v)} onChange={v => setSignup(s => ({ ...s, confirm: v }))} />
                {signupError && <p className="velora-auth-alert error" role="alert">{signupError}</p>}
                <button type="submit" className="velora-auth-primary" disabled={busy}>{busy ? 'PLEASE WAIT…' : 'CREATE ACCOUNT'}</button>
              </form>
              <div className="velora-auth-switch"><span>Already have an account?</span><button type="button" className="velora-auth-switch-circle" onClick={() => switchFace(false)} aria-label="Back to login"><ArrowDownLeft size={20} /></button></div>
            </section>
          </div>
        </div>
      )}
      <footer className="velora-auth-footer">A little progress, every day.</footer>
    </main>
  )
}

function AuthField({ label, type = 'text', value, onChange, autoComplete, visible, onToggle }: {
  label: string; type?: 'text' | 'email' | 'password'; value: string; onChange: (value: string) => void
  autoComplete?: string; visible?: boolean; onToggle?: () => void
}) {
  const inputType = type === 'password' && visible ? 'text' : type
  return <div className="velora-auth-field"><div className="velora-auth-input-group"><div className="velora-auth-electric-glow" aria-hidden="true" /><div className="velora-auth-electric-border" aria-hidden="true" /><input type={inputType} placeholder=" " value={value} onChange={e => onChange(e.target.value)} autoComplete={autoComplete} required /><label>{label}</label>{onToggle && <button type="button" className="velora-auth-password" onClick={onToggle} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>}</div></div>
}

function AuthColorInteraction() {
  useEffect(() => {
    const root = document.querySelector('.velora-auth')
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const colors = ['#ff5ab7', '#a66bff', '#4f8cff', '#32d6e8']
    let colorIndex = 0
    let last = 0
    let count = 0
    const addTrail = (x: number, y: number, click = false) => {
      const now = performance.now()
      if (!click && now - last < 24) return
      last = now
      const dot = document.createElement('span')
      dot.className = click ? 'velora-auth-click-ripple' : 'velora-auth-color-trail'
      dot.style.setProperty('--trail-color', colors[colorIndex++ % colors.length])
      dot.style.left = x + 'px'
      dot.style.top = y + 'px'
      root.appendChild(dot)
      count++
      window.setTimeout(() => { dot.remove(); count = Math.max(0, count - 1) }, click ? 900 : 1250)
      if (count > 55) {
        const oldest = root.querySelector('.velora-auth-color-trail, .velora-auth-click-ripple')
        oldest?.remove()
      }
    }
    const move: EventListener = event => { const pointer = event as PointerEvent; addTrail(pointer.clientX, pointer.clientY) }
    const down: EventListener = event => { const pointer = event as PointerEvent; addTrail(pointer.clientX, pointer.clientY, true) }
    root.addEventListener('pointermove', move, { passive: true })
    root.addEventListener('pointerdown', down, { passive: true })
    return () => { root.removeEventListener('pointermove', move); root.removeEventListener('pointerdown', down) }
  }, [])
  return null
}