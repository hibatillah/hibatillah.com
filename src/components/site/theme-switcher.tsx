"use client"

import { useTheme } from "@ecosy/next-themes"
import { MoonIcon, SunIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import { cn } from "@/lib/utils"

/** Toggles light and dark. Both icons render and CSS picks one, so the server markup matches. */
export function ThemeSwitcher({ className }: { className?: string }) {
	const { resolvedTheme, setTheme } = useTheme()

	return (
		<Button
			variant="ghost"
			size="icon"
			aria-label="Toggle theme"
			className={cn("text-muted-foreground hover:text-foreground", className)}
			onClick={() => {
				const theme = resolvedTheme === "dark" ? "light" : "dark"
				setTheme(theme)
				trackEvent("theme_changed", { theme })
			}}
		>
			<SunIcon className="dark:hidden" />
			<MoonIcon className="hidden dark:block" />
		</Button>
	)
}
