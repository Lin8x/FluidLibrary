import "./styles.css";
import "./fonts.css";
import { boot } from "./lib/core";
import { start } from "virtual:fl-app";

boot()
  .then(() => start())
  .catch((e) => {
    document.getElementById("app")!.innerHTML = `<div class="bootfail"><h1>FluidLibrary couldn't start</h1><p>${String(e?.message ?? e).replace(/</g, "&lt;")}</p></div>`;
  });
