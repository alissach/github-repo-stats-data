export type Theme = "light" | "dark"

export const initialTheme = (): Theme => {
  try {
    const saved = localStorage.getItem("theme")
    if (saved === "light" || saved === "dark") return saved
  } catch {
    // Storage is blocked, so fall through to the system setting
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export const applyTheme = (theme: Theme) =>
  document.documentElement.classList.toggle("dark", theme === "dark")

export const saveTheme = (theme: Theme) => {
  try {
    localStorage.setItem("theme", theme)
  } catch {
    // Storage is blocked, so the choice lasts until the page reloads
  }
}
