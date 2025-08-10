import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import SignupPage from './pages/SignupPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SettingsPage from './pages/SettingsPage';
import AIInsightsPage from './pages/AIInsightsPage';
import MarketDeepResearchPage from './pages/MarketDeepResearchPage';
import ResearchChatPage from './pages/ResearchChatPage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/ai-insights" element={<AIInsightsPage />} />
        <Route path="/market-deep-research" element={<MarketDeepResearchPage />} />
        <Route path="/research-chat" element={<ResearchChatPage />} />
        {/* Add more routes here later */}
      </Routes>
    </Router>
  );
}

export default App;
