import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import Overview from "./pages/Overview.jsx";
import Changes from "./pages/Changes.jsx";
import Endpoints from "./Endpoints.jsx";
import Help from "./pages/Help.jsx";
import Profile from "./pages/Profile.jsx";
import EndpointDetail from "./pages/EndpointDetail.jsx";
import { apiFetch } from "./api.js";

function App({ onLogout }) {
  const [projectId, setProjectId] = useState("");
  const [environment, setEnvironment] = useState("production");
  const [events, setEvents] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  // Clear old alerts as soon as another project or environment is chosen
  const reset = useCallback(() => {
    setEvents([]);
    setLoaded(false);
  }, []);
  const selectProject = useCallback(
    (id) => {
      setProjectId(id);
      reset();
    },
    [reset],
  );
  const selectEnvironment = useCallback(
    (name) => {
      setEnvironment(name);
      reset();
    },
    [reset],
  );

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    const load = () =>
      apiFetch(
        `/api/drift-events?projectId=${projectId}&environment=${environment}`,
      )
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data) => {
          if (!active) return;
          setEvents(data);
          setLoaded(true);
          setError("");
        })
        .catch(() => active && setError("Cannot reach the DriftWatch server"));

    load();
    const timer = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [projectId, environment]);

  const data = { events, loaded, projectId, environment };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <DashboardLayout
              projectId={projectId}
              environment={environment}
              onProject={selectProject}
              onEnvironment={selectEnvironment}
              error={error}
              onLogout={onLogout}
            />
          }
        >
          <Route index element={<Overview {...data} />} />
          <Route path="changes" element={<Changes {...data} />} />
          <Route
            path="endpoints"
            element={
              <Endpoints
                key={`${projectId}-${environment}`}
                projectId={projectId}
                environment={environment}
              />
            }
          />
           
          <Route path="setup" element={null} />
          <Route path="help" element={<Help {...data} />} />
          <Route path="profile" element={<Profile />} />
          <Route path="endpoint" element={<EndpointDetail projectId={projectId} environment={environment} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
