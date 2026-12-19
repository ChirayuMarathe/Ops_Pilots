import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { ProjectDetail } from './pages/ProjectDetail';
import { DeployWorkflow } from './pages/DeployWorkflow';
import { Pipelines } from './pages/Pipelines';
import { PipelineDetail } from './pages/PipelineDetail';
import { Integrations } from './pages/Integrations';
import { Containers } from './pages/Containers';
import { Kubernetes } from './pages/Kubernetes';
import { Metrics } from './pages/Metrics';
import { Logs } from './pages/Logs';
import { Dashboards } from './pages/Dashboards';
import { Terraform } from './pages/Terraform';
import { Incidents } from './pages/Incidents';
import { Security } from './pages/Security';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050507] flex items-center justify-center text-[#8B95A7] font-mono text-xs">
        Initializing OpsPilot session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const PublicLanding = () => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) return <Navigate to="/console" replace />;
  return <Landing />;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicLanding />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/console"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:slug" element={<ProjectDetail />} />
            <Route path="deploy" element={<DeployWorkflow />} />

            <Route path="pipelines" element={<Pipelines />} />
            <Route path="pipelines/:pipelineId/history" element={<PipelineDetail />} />
            <Route path="integrations" element={<Integrations />} />

            <Route path="infrastructure/containers" element={<Containers />} />
            <Route path="infrastructure/kubernetes" element={<Kubernetes />} />
            <Route path="infrastructure/terraform" element={<Terraform />} />

            <Route path="observability/metrics" element={<Metrics />} />
            <Route path="observability/dashboards" element={<Dashboards />} />
            <Route path="observability/logs" element={<Logs />} />

            <Route path="incidents" element={<Incidents />} />
            <Route path="security" element={<Security />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
