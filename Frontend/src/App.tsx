import { useContext } from 'react';
import { AuthContext } from './context/AuthContext';
import ChatPage from './pages/ChatPage';
import LoginPage from './pages/LoginPage';


function App() {
    const auth = useContext(AuthContext);

    console.log('=== APP RENDER ===');
    console.log('Loading:', auth?.loading);
    console.log('User:', auth?.user?.username);
    console.log('Path:', window.location.pathname);

    if (!auth) {
        return <div className="bg-black h-screen text-white flex items-center justify-center">Auth Error</div>;
    }

    if (auth.loading) {
        return (
            <div className="bg-black h-screen text-white flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mx-auto mb-4"></div>
                    <div>Loading...</div>
                </div>
            </div>
        );
    }

    // Если пользователь есть - показываем чат, иначе логин
    if (auth.user) {
        console.log('✅ Showing ChatPage for:', auth.user.username);
        return <ChatPage />;
    } else {
        console.log('❌ Showing LoginPage');
        return <LoginPage />;
    }
}

export default App;
