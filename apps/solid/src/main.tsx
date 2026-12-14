import { render } from "@solidjs/web";
import { App } from "./App";
import "./index.css";

const root = document.getElementById("app");
if (!root) {
  throw new Error("#app が見つかりません");
}

render(() => <App />, root);
