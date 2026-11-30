import Link from "next/link"

import { SiteFrame } from "@/components/site/site-frame"
import { Button } from "@/components/ui/button"

export default function NotFound() {
	return (
		<SiteFrame>
			<div className="a2-in a2-nf">
				<h1 className="text-2xl/8 font-semibold tracking-tight">404 - Page not found</h1>
				<p>The page you're looking for doesn't exist or has been moved.</p>
				<Button className="mt-4" render={<Link href="/" />} nativeButton={false}>
					Back to Home
				</Button>
			</div>
		</SiteFrame>
	)
}
