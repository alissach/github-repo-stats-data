export type Theme = "light" | "dark"

export const initialTheme = (): Theme => {
  const saved = localStorage.getItem("theme")
  if (saved === "light" || saved === "dark") return saved
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export const applyTheme = (theme: Theme) =>
  document.documentElement.classList.toggle("dark", theme === "dark")
