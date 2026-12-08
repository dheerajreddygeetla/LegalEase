import { Helmet } from 'react-helmet-async';
import ChatContainer from '../components/chat/ChatContainer';

const Assistant = () => {
  return (
    <>
      <Helmet>
        <title>AI Legal Assistant | LegalEase AI</title>
      </Helmet>
      <ChatContainer />
    </>
  );
};

export default Assistant;
