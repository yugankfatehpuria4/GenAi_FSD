import "../auth.form.scss";
import { useNavigate, Link } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { useState } from 'react';
import ThreeBackground from '../../interview/components/ThreeBackground';

const Login = () => {
    const {loading,error,handleLogin} = useAuth();
    const [email, setemail] = useState("");
    const [password, setpassword] = useState("");
    const navigate = useNavigate();
    const handlesubmit = async(e) => {
        e.preventDefault();
        const success = await handleLogin({email,password});
        if (success) navigate("/dashboard");
    }
    if(loading){
        return (<main>
            <h1>Loading....</h1>
        </main>)
    }
  return (
    <main className="auth-page">
        <ThreeBackground />

        <section className="auth-shell">
            <Link to="/" className="auth-logo">
                <span className="auth-logo__spark">✦</span>
                InterviewMaster
            </Link>

            <div className="auth-grid">
                <aside className="auth-copy" aria-label="InterviewMaster account benefits">
                    <span className="auth-badge">AI-Powered Interview Preparation</span>
                    <h1>Welcome back to focused prep.</h1>
                    <p>
                        Sign in to continue tracking your target roles, custom interview questions,
                        skill gaps, study roadmap, and ATS-friendly resume output.
                    </p>

                    <div className="auth-insights" aria-hidden="true">
                        <div>
                            <span>84%</span>
                            <small>Match score preview</small>
                        </div>
                        <div>
                            <span>5 days</span>
                            <small>Structured prep plan</small>
                        </div>
                    </div>
                </aside>

                <div className="form-container auth-card">
                    <div className="auth-card__header">
                        <p className="auth-eyebrow">Secure sign in</p>
                        <h2>Login</h2>
                        <p>Access your AI interview dashboard.</p>
                    </div>

                    <form onSubmit={handlesubmit}>
                        <div className="input-group">
                            <label htmlFor="email">Email</label>
                            <input
                                onChange={(e)=>{setemail(e.target.value)}}
                                value={email}
                                type="email"
                                id='email'
                                name='email'
                                placeholder='Enter email address'
                                autoComplete="email"
                            />
                        </div>
                        <div className="input-group">
                            <label htmlFor="password">Password</label>
                            <input
                                onChange={(e)=>{setpassword(e.target.value)}}
                                value={password}
                                type="password"
                                id='password'
                                name='password'
                                placeholder='Enter password'
                                autoComplete="current-password"
                            />
                        </div>
                        {error && <p className="auth-error">{error}</p>}
                        <button className='button primary-button auth-submit' type='submit'>Login</button>
                    </form>

                    <p className="auth-switch">Don't have an account? <Link to="/register">Register</Link></p>
                </div>
            </div>
        </section>
    </main>
  )
}

export default Login
