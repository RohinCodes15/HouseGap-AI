import { createBrowserRouter, type RouteObject } from "react-router";
import Action from "../pages/Action";
import Check from "../pages/Check";
import Cupertino from "../pages/Cupertino";
import How from "../pages/How";
import Problem from "../pages/Problem";
import { Layout, NotFound } from "./Layout";

export const routes: RouteObject[] = [
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Problem },
      { path: "check", Component: Check },
      { path: "cupertino", Component: Cupertino },
      { path: "action", Component: Action },
      { path: "how", Component: How },
      { path: "*", Component: NotFound },
    ],
  },
];

export const router = createBrowserRouter(routes);
