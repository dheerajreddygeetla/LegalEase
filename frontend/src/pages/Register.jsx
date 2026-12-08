import { Helmet } from 'react-helmet-async';
import RegisterForm from '../components/auth/RegisterForm';

const Register = () => {
  return (
    <>
      <Helmet>
        <title>Create Free Account | LegalEase AI</title>
      </Helmet>
      <RegisterForm />
    </>
  );
};

export default Register;
