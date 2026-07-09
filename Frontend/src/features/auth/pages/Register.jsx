import { useNavigate,Link } from 'react-router';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';

const Register = () => {
    const navigate = useNavigate();
    const [username, setusername] = useState("")
    const [email, setemail] = useState("")
    const [password, setpassword] = useState("")

    const {loading, handleRegister} = useAuth();

    const handlesubmit = async (e) => {
        e.preventDefault();
        await handleRegister({username, email, password});
        navigate("/dashboard");
    }
    if(loading){
        return (<main>
            <h1>Loading....</h1>
        </main>)
    }
  return (
    <main>
        <div className="form-container">
            <h1>Register</h1>
            <form onSubmit={handlesubmit}>
                <div className="input-group">
                    <label htmlFor="username">Username</label>
                    <input
                     onChange={(e) => setusername(e.target.value)}
                     type="text" id='username' name='username' placeholder='Enter username'/>
                </div>
                <div className="input-group">
                    <label htmlFor="email">Email</label>
                    <input 
                     onChange={(e) => setemail(e.target.value)}
                     type="email" id='email'name='email' placeholder='Enter email address'/>
                </div>
                <div className="input-group">
                    <label htmlFor="password">Password</label>
                    <input 
                     onChange={(e) => setpassword(e.target.value)}
                     type="password" id='password'name='password' placeholder='Enter password'/>
                </div>
                <button className='button primary-button' type='submit'>Register</button>
            </form>
            <p>Already have an account? <Link to="/login">Login</Link></p>
        </div>
    </main>
  )
}

export default Register
