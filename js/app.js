(() => {
    const TARGET_BASE_URL = "https://honeycatray.github.io/honeycat-arcade/";
    const THEME_STORAGE_KEY = "miniArcade_theme";

    const themeToggleButton = document.getElementById("themeToggleButton");
    const themeToggleLabel = document.getElementById("themeToggleLabel");
    const primaryCtaLink = document.getElementById("primaryCtaLink");
    const preservedParamsNote = document.getElementById("preservedParamsNote");
    const darkMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    function readSavedTheme() {
        try {
            const value = window.localStorage.getItem(THEME_STORAGE_KEY);
            return value === "dark" || value === "light" ? value : null;
        } catch {
            return null;
        }
    }

    function saveTheme(theme) {
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch {
            // 忽略私密瀏覽或儲存受限錯誤
        }
    }

    function resolveActiveTheme() {
        const explicitTheme = document.documentElement.dataset.theme;
        if (explicitTheme === "dark" || explicitTheme === "light") {
            return explicitTheme;
        }
        return darkMediaQuery.matches ? "dark" : "light";
    }

    function syncThemeButton(activeTheme) {
        if (!themeToggleButton) {
            return;
        }

        const isDark = activeTheme === "dark";
        themeToggleButton.setAttribute("aria-pressed", String(isDark));
        themeToggleButton.setAttribute(
            "aria-label",
            isDark ? "切換為淺色模式" : "切換為深色模式"
        );

        if (themeToggleLabel) {
            themeToggleLabel.textContent = isDark ? "淺色模式" : "深色模式";
        }
    }

    let hasManualOverride = false;

    function applyTheme(theme, persist = false) {
        document.documentElement.dataset.theme = theme;
        syncThemeButton(theme);

        if (persist) {
            hasManualOverride = true;
            saveTheme(theme);
        }
    }

    const initialSavedTheme = readSavedTheme();
    if (initialSavedTheme) {
        hasManualOverride = true;
        applyTheme(initialSavedTheme, false);
    } else {
        syncThemeButton(resolveActiveTheme());
    }

    if (themeToggleButton) {
        themeToggleButton.addEventListener("click", () => {
            const nextTheme = resolveActiveTheme() === "dark" ? "light" : "dark";
            applyTheme(nextTheme, true);
        });
    }

    function handleSystemThemeChange() {
        if (!hasManualOverride && !readSavedTheme()) {
            delete document.documentElement.dataset.theme;
            syncThemeButton(resolveActiveTheme());
        }
    }

    if (typeof darkMediaQuery.addEventListener === "function") {
        darkMediaQuery.addEventListener("change", handleSystemThemeChange);
    } else if (typeof darkMediaQuery.addListener === "function") {
        darkMediaQuery.addListener(handleSystemThemeChange);
    }

    function buildTargetUrl() {
        const targetUrl = new URL(TARGET_BASE_URL);
        targetUrl.search = window.location.search;
        targetUrl.hash = window.location.hash;
        return targetUrl.toString();
    }

    function syncCtaDestination() {
        if (!primaryCtaLink) {
            return;
        }

        const destination = buildTargetUrl();
        primaryCtaLink.href = destination;

        const preservedSuffix = `${window.location.search}${window.location.hash}`;
        if (preservedParamsNote) {
            if (preservedSuffix) {
                preservedParamsNote.textContent = `將自動保留目前參數（${preservedSuffix}）前往新版頁面`;
                preservedParamsNote.hidden = false;
            } else {
                preservedParamsNote.textContent = "";
                preservedParamsNote.hidden = true;
            }
        }
    }

    syncCtaDestination();
    window.addEventListener("hashchange", syncCtaDestination);

    if (primaryCtaLink) {
        primaryCtaLink.addEventListener("click", () => {
            primaryCtaLink.href = buildTargetUrl();
        });
    }

    if ("serviceWorker" in navigator) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("./sw.js").catch(() => {
                // Service Worker 註冊失敗時不影響主畫面運作
            });
        });
    }
})();
