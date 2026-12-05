import { createBrowserRouter, type RouteObject } from "react-router";
import { StateBlock } from "../components/StateBlock";
import { Layout, NotFound, RouteError } from "./Layout";

const page = (load: () => Promise<{ default: React.ComponentType }>) => ({
  lazy: async () => ({ Component: (await load()).default }),
});

export const routes: RouteObject[] = [
  {
    path: "/",
    Component: Layout,
    ErrorBoundary: RouteError,
    HydrateFallback: () => (
      <div className="page">
        <StateBlock variant="loading" title="Loading HousingGap AI" />
      </div>
    ),
    children: [
      { index: true, ...page(() => import("../features/Landing")) },
      { path: "dashboard", ...page(() => import("../features/Dashboard")) },
      { path: "projects", ...page(() => import("../features/Projects")) },
      { path: "projects/:id", ...page(() => import("../features/ProjectDetail")) },
      { path: "predict", ...page(() => import("../features/Predict")) },
      { path: "scenarios", ...page(() => import("../features/Scenarios")) },
      { path: "methodology", ...page(() => import("../features/Methodology")) },
      { path: "brief", ...page(() => import("../features/Brief")) },
      { path: "*", Component: NotFound },
    ],
  },
];

export const router = createBrowserRouter(routes);
