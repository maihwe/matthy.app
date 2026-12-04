import { ArrowLeft, ArrowRight, ShieldCheck, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { post } from './api';
import { Brand } from './components';

function PasswordField({ id = 'password' }) {
  return (
    <label className="field" htmlFor={id}>
      Password
      <input id={id} name="password" type="password" autoComplete="current-password" maxLength={4096} required />
    </label>
  );
}

function CodeField({ recovery = false }) {
  return (
    <label className="field" htmlFor="verification-code">
      {recovery ? 'Verification or recovery code' : 'Verification code'}
      <input
        id="verification-code"
        name="code"
        autoComplete="one-time-code"
        inputMode={recovery ? 'text' : 'numeric'}
        autoCapitalize="none"
        spellCheck={false}
        maxLength={recovery ? 24 : 6}
        pattern={recovery ? undefined : '[0-9]{6}'}
        required
      />
    </label>
  );
}

export default function SignIn({ onSignedIn, notice }) {
  const [step, setStep] = useState({ kind: 'password' });
  const [identifier, setIdentifier] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(notice);

  function reset() {
    setStep({ kind: 'password' });
    setError('');
    setMessage('');
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError('');
    setMessage('');
    try {
      switch (step.kind) {
        case 'password': {
          const result = await post('/auth/login/', {
            identifier: identifier.trim(),
            password: form.get('password'),
          });
          if (result.mfa_required) {
            setStep({
              kind: result.enrollment_required ? 'setup' : 'challenge',
              token: result.mfa_token,
              method: result.method,
              smsSent: result.sms_sent,
            });
          } else {
            onSignedIn(result);
          }
          break;
        }
        case 'setup': {
          const result = await post('/auth/mfa/enable/', {
            method: 'TOTP',
            current_password: form.get('password'),
            mfa_token: step.token,
          });
          setStep({ kind: 'confirm', token: step.token, secret: result.secret });
          break;
        }
        case 'confirm': {
          const result = await post('/auth/mfa/confirm/', {
            code: form.get('code'),
            mfa_token: step.token,
          });
          setStep({ kind: 'recovery', codes: result.recovery_codes });
          break;
        }
        case 'challenge': {
          const result = await post('/auth/mfa/challenge/', {
            code: form.get('code').replace(/[\s-]/g, '').toLowerCase(),
            mfa_token: step.token,
          });
          onSignedIn(result);
          break;
        }
        default:
          break;
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  const text = {
    password: ['Sign in', 'Use your IHWEZA account to open your groups.', 'Sign in'],
    setup: ['Set up verification', 'Confirm your password to connect an authenticator app.', 'Continue'],
    confirm: ['Connect your authenticator', 'Enter this setup key in your authenticator, then enter its six-digit code.', 'Confirm setup'],
    challenge: [
      'Verify your sign-in',
      step.method === 'TOTP'
        ? 'Enter the code from your authenticator app or use a recovery code.'
        : step.smsSent
          ? 'Enter the code sent to your phone or use a recovery code.'
          : 'The text message could not be sent. Use a recovery code to continue.',
      'Verify',
    ],
    recovery: ['Save your recovery codes', 'Each code can be used once. Save them securely before you continue.', 'Return to sign-in'],
  };
  const [title, description, button] = text[step.kind];

  return (
    <main className="sign-in">
      <aside className="sign-in-brand">
        <Brand />
        <div className="brand-art" aria-hidden="true">
          <div className="art-orbit"><UsersRound size={66} strokeWidth={1.1} /></div>
        </div>
        <p className="brand-tagline">Together We Move.</p>
      </aside>
      <section className="sign-in-main" aria-labelledby="sign-in-title">
        <div className="sign-in-card">
          <span className="form-icon"><ShieldCheck size={25} aria-hidden="true" /></span>
          <h1 id="sign-in-title">{title}</h1>
          <p className="muted">{description}</p>
          {message && <p className="notice" role="status">{message}</p>}
          {error && <p className="notice error" role="alert">{error}</p>}
          {step.kind === 'recovery' ? (
            <>
              <ul className="recovery-codes">
                {step.codes.map((code) => <li key={code}><code>{code}</code></li>)}
              </ul>
              <button className="button primary" type="button" onClick={reset}>{button}</button>
            </>
          ) : (
            <form key={step.kind} onSubmit={submit} className="auth-form">
              {step.kind === 'password' && (
                <label className="field" htmlFor="identifier">
                  Phone number or email
                  <input
                    id="identifier"
                    name="identifier"
                    autoComplete="username"
                    maxLength={254}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    required
                  />
                </label>
              )}
              {['password', 'setup'].includes(step.kind) && <PasswordField />}
              {step.kind === 'confirm' && <code className="setup-key">{step.secret}</code>}
              {['confirm', 'challenge'].includes(step.kind) && <CodeField recovery={step.kind === 'challenge'} />}
              <button className="button primary" type="submit" disabled={saving}>
                {saving ? 'Please wait…' : button} <ArrowRight size={17} aria-hidden="true" />
              </button>
              {step.kind !== 'password' && (
                <button className="text-button" type="button" onClick={reset} disabled={saving}>
                  <ArrowLeft size={16} aria-hidden="true" /> Start sign-in again
                </button>
              )}
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
