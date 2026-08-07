import "../auth.form.scss";
import { useNavigate, Link } from 'react-router';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import ThreeBackground from '../../interview/components/ThreeBackground';

const Register = () => {
    const navigate = useNavigate();
    const [username, setusername] = useState("")
    const [email, setemail] = useState("")
    const [password, setpassword] = useState("")

    const {loading, error, handleRegister} = useAuth();

    const handlesubmit = async (e) => {
        e.preventDefault();
        const success = await handleRegister({username, email, password});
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
                    <span className="auth-badge">Start preparing smarter</span>
                    <h1>Create your AI prep workspace.</h1>
                    <p>
                        Save tailored mock questions, uncover role-specific skill gaps,
                        generate a 5-day roadmap, and keep your resume aligned with each job.
                    </p>

                    <div className="auth-insights" aria-hidden="true">
                        <div>
                            <span>3 steps</span>
                            <small>Profile, role, results</small>
                        </div>
                        <div>
                            <span>ATS</span>
                            <small>Resume tailoring</small>
                        </div>
                    </div>
                </aside>

                <div className="form-container auth-card">
                    <div className="auth-card__header">
                        <p className="auth-eyebrow">Create account</p>
                        <h2>Register</h2>
                        <p>Set up your interview preparation dashboard.</p>
                    </div>

                    <form onSubmit={handlesubmit}>
                        <div className="input-group">
                            <label htmlFor="username">Username</label>
                            <input
                                onChange={(e) => setusername(e.target.value)}
                                value={username}
                                type="text"
                                id='username'
                                name='username'
                                placeholder='Enter username'
                                autoComplete="username"
                            />
                        </div>
                        <div className="input-group">
                            <label htmlFor="email">Email</label>
                            <input
                                onChange={(e) => setemail(e.target.value)}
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
                                onChange={(e) => setpassword(e.target.value)}
                                value={password}
                                type="password"
                                id='password'
                                name='password'
                                placeholder='Enter password'
                                autoComplete="new-password"
                            />
                        </div>
                        {error && <p className="auth-error">{error}</p>}
                        <button className='button primary-button auth-submit' type='submit'>Register</button>
                    </form>

                    <p className="auth-switch">Already have an account? <Link to="/login">Login</Link></p>
                </div>
            </div>
        </section>
    </main>
  )
}

export default Register
