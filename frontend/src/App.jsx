import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './Layout';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Teams from './pages/Teams';
import Projects from './pages/Projects';
import Intelligence from './pages/Intelligence';
import Visuals from './pages/Visuals';
import Learning from './pages/Learning';
import Login from './pages/Login';
import AccountRequests from './pages/AccountRequests';
import { useStore } from './store';

function App() {
  const fetchAll = useStore(s => s.fetchAll);
  const user = useStore(s => s.user);

  useEffect(() => {
    if (user) {
      fetchAll();
    }
  }, [fetchAll, user]);

  if (!user) {
    return <Login />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="employees" element={<Employees />} />
          <Route path="teams" element={<Teams />} />
          <Route path="projects" element={<Projects />} />
          <Route path="visuals" element={<Visuals />} />
           <Route path="learning" element={<Learning />} />
          <Route path="intelligence" element={<Intelligence />} />
          <Route path="requests" element={<AccountRequests />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
