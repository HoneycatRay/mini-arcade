(() => {
    const STORAGE_KEY = "miniArcade_theme";
    let savedTheme = null;

    try {
        savedTheme = window.localStorage.getItem(STORAGE_KEY);
    } catch {
        savedTheme = null;
    }

    if (savedTheme === "dark" || savedTheme === "light") {
        document.documentElement.dataset.theme = savedTheme;
    }
})();
