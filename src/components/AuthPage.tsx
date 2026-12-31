import { useEffect, useState } from 'react'
import { ArrowDownLeft, CheckCircle2, Eye, EyeOff, Loader2, Plus, ShieldCheck, Wallet } from 'lucide-react'
import { supabase } from '../supabase'

type AuthValues = { email: string; password: string }
type SignupValues = { name: string; email: string; password: string; confirm: string }
type FieldErrors = Partial<Record<keyof SignupValues, string>> & { loginEmail?: string; loginPassword?: string }
const REMEMBER_KEY = 'velora-auth-remember-email'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AuthPage() {
  const [flipped, setFlipped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [login, setLogin] = useState<AuthValues>({ email: '', password: '' })
  const [signup, setSignup] = useState<SignupValues>({ name: '', email: '', password: '', confirm: '' })
  const [remember, setRemember] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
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
    setFieldErrors({})
    setFlipped(next)
  }

  function updateLogin(key: keyof AuthValues, value: string) {
    setLogin(v => ({ ...v, [key]: value }))
    setFieldErrors(v => ({ ...v, [key === 'email' ? 'loginEmail' : 'loginPassword']: undefined }))
  }

  function updateSignup(key: keyof SignupValues, value: string) {
    setSignup(v => ({ ...v, [key]: value }))
    setFieldErrors(v => ({ ...v, [key]: undefined }))
  }

  async function submitLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!supabase || busy) return
    setLoginError('')
    setNotice('')
    const email = login.email.trim()
    const errors: FieldErrors = {}
    if (!email) errors.loginEmail = 'Enter your email address.'
    else if (!EMAIL_PATTERN.test(email)) errors.loginEmail = 'Enter a valid email address.'
    if (!login.password) errors.loginPassword = 'Enter your password.'
    setFieldErrors(errors)
    if (errors.loginEmail || errors.loginPassword) return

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
    const errors: FieldErrors = {}
    if (!name) errors.name = 'Enter your full name.'
    if (!email) errors.email = 'Enter your email address.'
    else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.'
    if (signup.password.length < 8) errors.password = 'Use at least 8 characters.'
    if (!signup.confirm) errors.confirm = 'Confirm your password.'
    else if (signup.confirm !== signup.password) errors.confirm = 'Passwords do not match.'
    setFieldErrors(errors)
    if (Object.keys(errors).length) return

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
        setFieldErrors({})
      }
    } catch {
      setSignupError('Unable to create your account right now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function forgotPassword() {
    if (!supabase || busy) return
    const email = login.email.trim()
    setLoginError('')
    setNotice('')
    if (!EMAIL_PATTERN.test(email)) {
      setFieldErrors(v => ({ ...v, loginEmail: 'Enter a valid email address first.' }))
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
          <button type="button" className="velora-auth-resend" disabled={busy} onClick={resendVerification}>{busy ? <><Loader2 className="velora-auth-spinner" size={15}/> SENDING…</> : 'Resend verification email'}</button>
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
                <AuthField id="velora-login-email" label="Email address" type="email" value={login.email} autoComplete="username" error={fieldErrors.loginEmail} disabled={busy} onChange={v => updateLogin('email', v)} />
                <AuthField id="velora-login-password" label="Password" type="password" value={login.password} autoComplete="current-password" error={fieldErrors.loginPassword} disabled={busy} visible={showLoginPassword} onToggle={() => setShowLoginPassword(v => !v)} onChange={v => updateLogin('password', v)} />
                <div className="velora-auth-options">
                  <label className="velora-auth-checkbox"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember me</label>
                  <button type="button" onClick={forgotPassword} disabled={busy}>{busy ? 'Please wait…' : 'Forgot Password?'}</button>
                </div>
                {loginError && <p className="velora-auth-alert error" role="alert">{loginError}</p>}
                {notice && <p className="velora-auth-alert success" role="status">{notice}</p>}
                <button type="submit" className="velora-auth-primary" disabled={busy} data-busy={busy}>{busy && <Loader2 className="velora-auth-spinner" size={16}/ >}{busy ? 'PLEASE WAIT…' : 'LOGIN'}</button>
              </form>
              <div className="velora-auth-switch"><span>Don’t have an account?</span><button type="button" className="velora-auth-switch-circle" onClick={() => switchFace(true)} aria-label="Open sign up"><Plus size={20} /></button></div>
            </section>

            <section className="velora-auth-panel velora-auth-signup" aria-hidden={!flipped} inert={!flipped || undefined}>
              <div className="velora-auth-logo"><ShieldCheck size={28} /></div>
              <h1>Create account</h1>
              <p className="velora-auth-subtitle">Plan your goals and track every bit you save</p>
              <form onSubmit={submitSignup} noValidate>
                <AuthField id="velora-signup-name" label="Full name" value={signup.name} autoComplete="name" error={fieldErrors.name} disabled={busy} onChange={v => updateSignup('name', v)} />
                <AuthField id="velora-signup-email" label="Email address" type="email" value={signup.email} autoComplete="email" error={fieldErrors.email} disabled={busy} onChange={v => updateSignup('email', v)} />
                <AuthField id="velora-signup-password" label="Password" type="password" value={signup.password} autoComplete="new-password" error={fieldErrors.password} disabled={busy} visible={showSignupPassword} onToggle={() => setShowSignupPassword(v => !v)} onChange={v => updateSignup('password', v)} />
                <AuthField id="velora-signup-confirm" label="Confirm password" type="password" value={signup.confirm} autoComplete="new-password" error={fieldErrors.confirm} disabled={busy} visible={showConfirmPassword} onToggle={() => setShowConfirmPassword(v => !v)} onChange={v => updateSignup('confirm', v)} />
                {signupError && <p className="velora-auth-alert error" role="alert">{signupError}</p>}
                <button type="submit" className="velora-auth-primary" disabled={busy} data-busy={busy}>{busy && <Loader2 className="velora-auth-spinner" size={16}/ >}{busy ? 'PLEASE WAIT…' : 'CREATE ACCOUNT'}</button>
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

function AuthField({ id, label, type = 'text', value, onChange, autoComplete, error, disabled, visible, onToggle }: {
  id: string; label: string; type?: 'text' | 'email' | 'password'; value: string; onChange: (value: string) => void
  autoComplete?: string; error?: string; disabled?: boolean; visible?: boolean; onToggle?: () => void
}) {
  const inputType = type === 'password' && visible ? 'text' : type
  const errorId = `${id}-error`
  return <div className="velora-auth-field">
    <div className="velora-auth-input-group">
      <div className="velora-auth-electric-glow" aria-hidden="true" />
      <div className="velora-auth-electric-border" aria-hidden="true" />
      <input id={id} type={inputType} placeholder=" " value={value} onChange={e => onChange(e.target.value)} autoComplete={autoComplete} disabled={disabled} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} />
      <label htmlFor={id}>{label}</label>
      {onToggle && <button type="button" className="velora-auth-password" onClick={onToggle} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>}
    </div>
    {error && <p id={errorId} className="velora-auth-field-error">{error}</p>}
  </div>
}

function AuthColorInteraction() {
  const MAX_TRAILS = 48
  const CLEANUP_MS = 1400
  useEffect(() => {
    const layer = document.querySelector<HTMLElement>('.velora-auth-color-layer')
    const root = layer?.parentElement
    if (!layer || !root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const styles = getComputedStyle(root)
    const palette = ['--va-swipe-pink', '--va-swipe-purple', '--va-swipe-blue', '--va-swipe-cyan'].map(token => styles.getPropertyValue(token).trim())
    let colorIndex = 0
    let previousPoint: {x:number;y:number} | null = null
    let trails: HTMLSpanElement[] = []
    const timers = new Set<number>()
    const removeLater = (element: HTMLSpanElement) => {
      const timer = window.setTimeout(() => { element.remove(); timers.delete(timer) }, CLEANUP_MS)
      timers.add(timer)
      element.addEventListener('animationend', () => element.remove(), { once: true })
    }
    const pointFromEvent = (event: PointerEvent) => {
      const bounds = root.getBoundingClientRect()
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    }
    const isEmptyBackground = (event: PointerEvent) => event.target instanceof Element && !event.target.closest('.velora-auth-wrapper, .velora-auth-success, .velora-auth-brand, .velora-auth-footer')
    const addTrail = (x: number, y: number, touch = false) => {
      const color = palette[colorIndex % palette.length]
      if (!color) return
      colorIndex += 1
      const trail = document.createElement('span')
      trail.className = 'velora-auth-color-trail'
      trail.style.left = `${x}px`
      trail.style.top = `${y}px`
      trail.style.setProperty('--trail-color', color)
      trail.style.setProperty('--trail-size', `${touch ? 240 : 190 + (colorIndex % 3) * 25}px`)
      layer.append(trail)
      trails.push(trail)
      trails = trails.filter(item => item.isConnected)
      if (trails.length > MAX_TRAILS) trails.shift()?.remove()
      removeLater(trail)
    }
    const addRipple = (x: number, y: number) => {
      const color = palette[colorIndex % palette.length]
      if (!color) return
      colorIndex += 1
      const ripple = document.createElement('span')
      ripple.className = 'velora-auth-click-ripple'
      ripple.style.left = `${x}px`
      ripple.style.top = `${y}px`
      ripple.style.setProperty('--trail-color', color)
      layer.append(ripple)
      removeLater(ripple)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!isEmptyBackground(event)) { previousPoint = null; return }
      const point = pointFromEvent(event)
      if (previousPoint) {
        const distance = Math.hypot(point.x - previousPoint.x, point.y - previousPoint.y)
        const steps = Math.min(3, Math.max(1, Math.floor(distance / 28)))
        for (let step = 1; step <= steps; step += 1) addTrail(previousPoint.x + (point.x - previousPoint.x) * step / steps, previousPoint.y + (point.y - previousPoint.y) * step / steps, event.pointerType === 'touch')
      } else addTrail(point.x, point.y, event.pointerType === 'touch')
      previousPoint = point
    }
    const onPointerDown = (event: PointerEvent) => {
      if ((event.pointerType === 'mouse' && event.button !== 0) || !isEmptyBackground(event)) return
      const point = pointFromEvent(event)
      addTrail(point.x, point.y, true)
      addRipple(point.x, point.y)
    }
    const onPointerLeave = () => { previousPoint = null }
    root.addEventListener('pointermove', onPointerMove, { passive: true })
    root.addEventListener('pointerdown', onPointerDown, { passive: true })
    root.addEventListener('pointerleave', onPointerLeave, { passive: true })
    return () => {
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('pointerdown', onPointerDown)
      root.removeEventListener('pointerleave', onPointerLeave)
      timers.forEach(timer => window.clearTimeout(timer))
      layer.replaceChildren()
    }
  }, [])
  return <div className="velora-auth-color-layer" aria-hidden="true" />
}
