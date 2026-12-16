import { useEffect } from 'react';
import { usersStore, sessionStore, langStore, logout } from './store';
import Login, { loginDemo } from './Login';
import CustomerApp from './Customer';
import DriverApp from './Driver';

export default function App() {
  const lang = langStore.use();
  const users = usersStore.use();
  const sessionId = sessionStore.use();
  const user = sessionId ? users[sessionId] : null;

  useEffect(() => {
    document.documentElement.lang = lang === 'km' ? 'km' : 'en';
  }, [lang]);

  // ?demo=driver or ?demo=customer logs straight in (handy for a second tab)
  useEffect(() => {
    const demo = new URLSearchParams(window.location.search).get('demo');
    if (!sessionStore.read() && (demo === 'driver' || demo === 'customer')) loginDemo(demo);
  }, []);

  let body;
  if (!user) body = <Login />;
  else if (user.role === 'driver') body = <DriverApp user={user} onSignOut={logout} />;
  else body = <CustomerApp user={user} onSignOut={logout} />;

  return (
    <div className="stage">
      <div className="app">{body}</div>
    </div>
  );
}
