export const THEME_KEY = "bazar-theme";

/** Runs before the first paint, so the page never flashes in the other theme. Until someone picks, it follows the phone or computer. */
export const THEME_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.classList.toggle("dark",t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)})()`;
