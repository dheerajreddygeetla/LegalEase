import { Helmet } from 'react-helmet-async';
import LoginForm from '../components/auth/LoginForm';

const Login = () => {
  return (
    <>
      <Helmet>
        <title>Sign In | LegalEase AI</title>
      </Helmet>
      <LoginForm />
    </>
  );
};

export default Login;
