import { createBrowserRouter, type RouteObject } from "react-router";
import Email from "../pages/Email";
import How from "../pages/How";
import MapPage from "../pages/MapPage";
import { Layout, NotFound } from "./Layout";

export const routes: RouteObject[] = [
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: MapPage },
      { path: "email", Component: Email },
      { path: "how", Component: How },
      { path: "*", Component: NotFound },
    ],
  },
];

export const router = createBrowserRouter(routes);
