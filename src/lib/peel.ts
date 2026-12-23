/**
 * Peel engine for the home stickers. Plain TypeScript, no React.
 *
 * The engine owns every mutable sticker and hands out a fresh snapshot per frame, so React
 * (with the React Compiler on) never reads an object that changed under it. Coordinates are
 * design pixels of the board layer; the layer may be scaled with a CSS transform.
 */

export type Point = [number, number]
export type StyleMap = Record<string, string | number>

export type StickerShape = {
	name: string
	/** Size of the source image, only its ratio is used. */
	width: number
	height: number
	/** Traced outline in percent of the image box. */
	outline: Point[]
}

export type StickerPlacement = {
	id: string
	shape: StickerShape
	imageSource: string
	x: number
	y: number
	width: number
	rotation: number
	/** Direction of the worn corner that stays lifted at rest, in degrees. */
	cornerAngle: number
	restLift: number
}

/** Which line the cue shows. */
export type Cue = "idle" | "held" | "keyboard" | "middle"

export type PeelInput = "mouse" | "touch" | "keyboard"

export type StickerFrame = {
	id: string
	imageSource: string
	label: string
	/** The pointer is near an edge, or the sticker is being peeled. */
	edge: boolean
	/** The sticker is off the board: held by the pointer or picked up with the keyboard. */
	raised: boolean
	box: StyleMap
	front: StyleMap
	/** Up to two folds: the one being peeled, and the worn corner, which stays curled. Always two entries. */
	flaps: { wrap: StyleMap; flap: StyleMap }[]
	hit: StyleMap
}

export type BoardSnapshot = { stickers: StickerFrame[]; cue: Cue; moved: boolean }

export type PointerInput = {
	button: number
	pointerType: string
	pointerId: number
	clientX: number
	clientY: number
	/** The hit element, which takes the pointer capture. */
	target: Element
}

export type KeyInput = { key: string; shiftKey: boolean; preventDefault: () => void }

/**
 * - idle: on the board, the worn corner lifted.
 * - armed: pressed on an edge, waiting for the drag to start. Nothing moves yet.
 * - peel: being peeled; the fold follows the pointer.
 * - held: off the board, following the pointer; the flap unfolds into the hand.
 * - keyboard: picked up with Enter, moved with the arrow keys.
 * - settle: pressed back onto the board.
 * - return: gliding home after "Put stickers back".
 */
type Mode = "idle" | "armed" | "peel" | "held" | "keyboard" | "settle" | "return"

type Sticker = {
	id: string
	name: string
	imageSource: string
	width: number
	height: number
	outline: Point[]
	center: Point
	area: number
	home: { x: number; y: number; rotation: number }
	homeOrder: number
	x: number
	y: number
	rotation: number
	order: number
	mode: Mode
	/** Outline point of the worn corner, and how far it lifts at rest. */
	restCorner: Point
	restLift: number
	/** Rest curl at the worn corner, and the length it eases toward. */
	curl: number
	curlTarget: number
	/** Point on the outline where the fold starts. */
	grabPoint: Point
	/** Fold vector from the grab point to the fold tip, and its target while peeling. */
	fold: Point
	foldTarget: Point
	/** Local pointer position at the press, and the edge point under it. */
	pressStart: Point
	pressGrab: Point
	pressTouch: boolean
	/** Small pull on the whole sticker when tugged against the fold. */
	tug: Point
	heldX: number
	heldY: number
	tilt: number
	tiltVelocity: number
	scale: number
	scaleVelocity: number
	returnFrom: { x: number; y: number; rotation: number }
	returnElapsed: number
	returnDelay: number
	keyboardHome: Point
	hot: boolean
	pressed: boolean
	moved: boolean
}

/** Share of the area that must be lifted before the sticker comes off the board. */
const PEEL_OFF_SHARE = 0.8
const PULL_OFF_DISTANCE = 42
/** The pointer must travel this far from the press before a peel starts, so a click never peels. */
const DRAG_START_MOUSE = 4
const DRAG_START_TOUCH = 8
const HELD_SCALE = 1.05
const KEYBOARD_SCALE = 1.06
/** Springs as stiffness and damping. Lift: no overshoot. Press: a small dip below 1 when it lands. */
const LIFT_SPRING = { stiffness: 520, damping: 46 }
const PRESS_SPRING = { stiffness: 700, damping: 30 }
const TILT_SPRING = { stiffness: 260, damping: 24 }
const MAX_TILT = 9
const RETURN_MS = 460
const RETURN_STAGGER_MS = [0, 45, 80, 110, 135]
const ARROW_STEP = 16
const ARROW_STEP_LARGE = 64
/** Share of a sticker's size kept between its centre and the board edges. */
const EDGE_KEEP = 0.3

export class PeelEngine {
	private stickers: Sticker[]
	private layer: HTMLElement | null = null
	private frameId = 0
	private lastTime = 0
	private topOrder = 10
	private pointer: Point = [0, 0]
	/** Smoothed horizontal pointer speed in layer pixels per millisecond, for the tilt. */
	private pointerSpeedX = 0
	private lastPointerTime = 0
	private calm = false
	private cue: Cue = "idle"
	private listener: ((snapshot: BoardSnapshot) => void) | null = null
	private peelListener: ((stickerId: string, input: PeelInput) => void) | null = null

	constructor(placements: StickerPlacement[]) {
		this.stickers = placements.map(buildSticker)
	}

	setLayer(layer: HTMLElement | null) {
		this.layer = layer
	}

	/** With reduced motion: no tilt, lift, press or glide. Dragging still works. */
	setCalm(calm: boolean) {
		this.calm = calm
	}

	subscribe(listener: (snapshot: BoardSnapshot) => void) {
		this.listener = listener
		return () => {
			this.listener = null
		}
	}

	/** Called once each time a sticker comes off the board, by pointer or by keyboard. */
	onPeelOff(listener: (stickerId: string, input: PeelInput) => void) {
		this.peelListener = listener
		return () => {
			this.peelListener = null
		}
	}

	destroy() {
		cancelAnimationFrame(this.frameId)
		this.frameId = 0
		this.listener = null
		this.peelListener = null
	}

	snapshot(): BoardSnapshot {
		return {
			stickers: this.stickers.map((sticker) => this.draw(sticker)),
			cue: this.cue,
			moved: this.stickers.some((sticker) => sticker.moved),
		}
	}

	pointerDown(index: number, input: PointerInput) {
		const sticker = this.stickers[index]
		if (!sticker || !this.layer || input.button !== 0) return
		if (sticker.mode !== "idle" && sticker.mode !== "keyboard" && sticker.mode !== "settle") return
		if (sticker.mode === "keyboard") this.stick(sticker)
		const pointer = this.toLayer(input)
		const local = this.toLocal(sticker, pointer)
		const touch = input.pointerType !== "mouse"
		const [edgePoint, distance] = nearestOnOutline(sticker.outline, local)
		try {
			input.target.setPointerCapture(input.pointerId)
		} catch {
			// The pointer may already be gone; the peel still works without capture.
		}
		this.pointer = pointer
		this.pointerSpeedX = 0
		if (distance <= this.grabZone(sticker, touch)) {
			sticker.mode = "armed"
			sticker.pressStart = local
			sticker.pressGrab = edgePoint
			sticker.pressTouch = touch
		} else {
			sticker.pressed = true
			this.say("middle")
		}
	}

	pointerMove(index: number, input: PointerInput) {
		const sticker = this.stickers[index]
		if (!sticker || !this.layer) return
		const pointer = this.toLayer(input)
		const now = performance.now()
		if (this.lastPointerTime) {
			const elapsed = Math.max(1, now - this.lastPointerTime)
			this.pointerSpeedX =
				this.pointerSpeedX * 0.6 + ((pointer[0] - this.pointer[0]) / elapsed) * 0.4
		}
		this.lastPointerTime = now
		this.pointer = pointer

		if (sticker.mode === "idle") {
			// Hover only changes the cursor near an edge. It never curls the sticker.
			if (input.pointerType !== "mouse" || sticker.pressed) return
			const [, distance] = nearestOnOutline(sticker.outline, this.toLocal(sticker, pointer))
			const hot = distance <= this.grabZone(sticker, false)
			if (hot !== sticker.hot) {
				sticker.hot = hot
				this.emit()
			}
			return
		}

		if (sticker.mode === "armed") {
			const travel = subtract(this.toLocal(sticker, pointer), sticker.pressStart)
			const threshold = sticker.pressTouch ? DRAG_START_TOUCH : DRAG_START_MOUSE
			if (Math.hypot(travel[0], travel[1]) < threshold) return
			this.startPeel(sticker)
		}

		if (sticker.mode === "peel") {
			const pull = subtract(this.toLocal(sticker, pointer), sticker.pressStart)
			const pullLength = Math.hypot(pull[0], pull[1])
			const inward = this.inward(sticker, sticker.grabPoint)
			const angle = Math.atan2(inward[0] * pull[1] - inward[1] * pull[0], dot(inward, pull))
			sticker.tug = [0, 0]
			if (Math.abs(angle) > 1.75) {
				// Pulled outward, away from the sticker: tug it, and pull it off past a threshold.
				sticker.foldTarget = multiply(inward, Math.min(14, pullLength * 0.4))
				sticker.tug = multiply(pull, Math.min(0.2, 8 / Math.max(pullLength, 1)))
				if (pullLength > PULL_OFF_DISTANCE) this.peelOff(sticker)
			} else {
				// The fold tip follows the pointer, kept within a cone around the inward direction.
				const clampedAngle = clamp(angle, -0.85, 0.85)
				const length = pullLength * Math.max(0.5, Math.cos(angle - clampedAngle))
				sticker.foldTarget = multiply(rotate(inward, (clampedAngle * 180) / Math.PI), length)
			}
			this.run()
		} else if (sticker.mode === "held") {
			this.run()
		}
	}

	pointerLeave(index: number) {
		const sticker = this.stickers[index]
		if (!sticker?.hot) return
		sticker.hot = false
		this.emit()
	}

	/** Pointer up and pointer cancel. */
	pointerUp(index: number) {
		const sticker = this.stickers[index]
		if (!sticker) return
		this.lastPointerTime = 0
		if (sticker.pressed) {
			sticker.pressed = false
			this.say("idle")
			return
		}
		if (sticker.mode === "armed") {
			// Pressed an edge without dragging: nothing happened, nothing moves.
			sticker.mode = "idle"
			this.emit()
		} else if (sticker.mode === "held") {
			this.stick(sticker)
		} else if (sticker.mode === "peel") {
			// Released early: the flap lays back down where it was.
			sticker.tug = [0, 0]
			sticker.foldTarget = [0, 0]
			sticker.mode = "settle"
			this.say("idle")
			this.run()
		}
	}

	keyDown(index: number, input: KeyInput) {
		const sticker = this.stickers[index]
		if (!sticker || !this.layer) return
		const step = input.shiftKey ? ARROW_STEP_LARGE : ARROW_STEP
		const arrows: Record<string, Point> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, -step],
			ArrowDown: [0, step],
		}
		const arrow = arrows[input.key]
		if (input.key === "Enter" || input.key === " ") {
			input.preventDefault()
			if (sticker.mode === "keyboard") {
				this.stick(sticker)
			} else if (sticker.mode === "idle" || sticker.mode === "settle") {
				sticker.mode = "keyboard"
				sticker.keyboardHome = [sticker.x, sticker.y]
				sticker.fold = [0, 0]
				sticker.foldTarget = [0, 0]
				sticker.order = ++this.topOrder
				sticker.moved = true
				this.peelListener?.(sticker.id, "keyboard")
				this.say("keyboard")
				this.run()
			}
		} else if (sticker.mode === "keyboard" && arrow) {
			// Keyboard moves are instant: no animation on a repeated key.
			input.preventDefault()
			sticker.x = this.clampX(sticker, sticker.x + arrow[0])
			sticker.y = this.clampY(sticker, sticker.y + arrow[1])
			this.emit()
		} else if (sticker.mode === "keyboard" && input.key === "Escape") {
			input.preventDefault()
			;[sticker.x, sticker.y] = sticker.keyboardHome
			this.stick(sticker)
		}
	}

	/** Losing focus sticks a picked-up sticker down. */
	blur(index: number) {
		const sticker = this.stickers[index]
		if (sticker?.mode === "keyboard") this.stick(sticker)
	}

	/** Every moved sticker glides home, one after another, nearest first. */
	reset() {
		const moved = this.stickers
			.filter(
				(sticker) =>
					sticker.x !== sticker.home.x ||
					sticker.y !== sticker.home.y ||
					sticker.rotation !== sticker.home.rotation,
			)
			.sort((first, second) => homeDistance(first) - homeDistance(second))
		this.stickers.forEach((sticker) => {
			sticker.moved = false
			sticker.hot = false
			sticker.pressed = false
			sticker.tug = [0, 0]
			sticker.fold = [0, 0]
			sticker.foldTarget = [0, 0]
			sticker.curlTarget = sticker.restLift
			sticker.order = sticker.homeOrder
			if (!moved.includes(sticker) || this.calm) {
				sticker.x = sticker.home.x
				sticker.y = sticker.home.y
				sticker.rotation = sticker.home.rotation
				sticker.scale = 1
				sticker.scaleVelocity = 0
				sticker.mode = "idle"
			}
		})
		if (!this.calm) {
			moved.forEach((sticker, order) => {
				sticker.mode = "return"
				sticker.returnFrom = { x: sticker.x, y: sticker.y, rotation: sticker.rotation }
				sticker.returnElapsed = 0
				sticker.returnDelay = RETURN_STAGGER_MS[order] ?? RETURN_STAGGER_MS.at(-1) ?? 0
				sticker.order = ++this.topOrder
			})
		}
		this.say("idle")
		this.run()
	}

	// ---------- internals ----------

	private emit() {
		this.listener?.(this.snapshot())
	}

	private say(cue: Cue) {
		if (this.cue === cue) return
		this.cue = cue
		this.emit()
	}

	private run() {
		if (this.frameId || typeof requestAnimationFrame !== "function") return
		this.lastTime = 0
		this.frameId = requestAnimationFrame((time) => this.step(time))
	}

	/** Pointer position in layer pixels, correct when the layer is scaled. */
	private toLayer(input: { clientX: number; clientY: number }): Point {
		const layer = this.layer
		if (!layer) return [0, 0]
		const bounds = layer.getBoundingClientRect()
		const layerScale = bounds.width / layer.offsetWidth || 1
		return [(input.clientX - bounds.left) / layerScale, (input.clientY - bounds.top) / layerScale]
	}

	private toLocal(sticker: Sticker, point: Point): Point {
		const local = rotate(subtract(point, [sticker.x, sticker.y]), -sticker.rotation)
		return [local[0] + sticker.width / 2, local[1] + sticker.height / 2]
	}

	private toWorld(sticker: Sticker, local: Point): Point {
		const point = rotate(
			[local[0] - sticker.width / 2, local[1] - sticker.height / 2],
			sticker.rotation,
		)
		return [sticker.x + point[0], sticker.y + point[1]]
	}

	private inward(sticker: Sticker, point: Point) {
		return normalize(subtract(sticker.center, point))
	}

	private grabZone(sticker: Sticker, touch: boolean) {
		return Math.max(touch ? 34 : 24, Math.min(sticker.width, sticker.height) * 0.2)
	}

	private clampX(sticker: Sticker, x: number) {
		const width = this.layer?.offsetWidth ?? 0
		if (!width) return x
		return clamp(x, sticker.width * EDGE_KEEP, width - sticker.width * EDGE_KEEP)
	}

	private clampY(sticker: Sticker, y: number) {
		const height = this.layer?.offsetHeight ?? 0
		if (!height) return y
		return clamp(y, sticker.height * EDGE_KEEP, height - sticker.height * EDGE_KEEP)
	}

	/**
	 * The drag passed the threshold. Grabbing near the worn corner continues its curl; grabbing
	 * anywhere else leaves the worn corner curled while the new side peels.
	 */
	private startPeel(sticker: Sticker) {
		const nearWornCorner =
			Math.hypot(
				sticker.pressGrab[0] - sticker.restCorner[0],
				sticker.pressGrab[1] - sticker.restCorner[1],
			) <= this.grabZone(sticker, sticker.pressTouch)
		sticker.mode = "peel"
		sticker.grabPoint = nearWornCorner ? sticker.restCorner : sticker.pressGrab
		sticker.fold = nearWornCorner
			? multiply(this.inward(sticker, sticker.restCorner), sticker.curl)
			: [0, 0]
		if (nearWornCorner) {
			sticker.curl = 0
			sticker.curlTarget = 0
		}
		sticker.order = ++this.topOrder
	}

	/**
	 * It comes off the board. The paper under the pointer stays under the pointer: the anchor
	 * starts at the fold tip and the flap unfolds while the sticker rises into the hand.
	 */
	private peelOff(sticker: Sticker) {
		const anchor = add(sticker.grabPoint, sticker.fold)
		const anchorWorld = this.toWorld(sticker, anchor)
		sticker.mode = "held"
		sticker.heldX = anchorWorld[0] + sticker.tug[0]
		sticker.heldY = anchorWorld[1] + sticker.tug[1]
		sticker.foldTarget = [0, 0]
		sticker.tug = [0, 0]
		sticker.tilt = 0
		sticker.tiltVelocity = 0
		sticker.moved = true
		this.peelListener?.(sticker.id, sticker.pressTouch ? "touch" : "mouse")
		this.say("held")
		this.run()
	}

	private stick(sticker: Sticker) {
		if (sticker.mode === "held") {
			// Turn the anchored pose back into a centre position, then lay it flat.
			const anchor = add(sticker.grabPoint, sticker.fold)
			sticker.rotation += sticker.tilt
			sticker.tilt = 0
			sticker.tiltVelocity = 0
			const offset = rotate(
				subtract([sticker.width / 2, sticker.height / 2], anchor),
				sticker.rotation,
			)
			sticker.x = sticker.heldX + offset[0]
			sticker.y = sticker.heldY + offset[1]
			sticker.fold = [0, 0]
		}
		sticker.x = this.clampX(sticker, sticker.x)
		sticker.y = this.clampY(sticker, sticker.y)
		sticker.foldTarget = [0, 0]
		sticker.mode = "settle"
		if (this.calm) sticker.scale = 1
		this.say("idle")
		this.run()
	}

	private step(time: number) {
		const elapsed = Math.min(40, this.lastTime ? time - this.lastTime : 16)
		this.lastTime = time
		const seconds = elapsed / 1000
		const ease = (rate: number) => (this.calm ? 1 : 1 - Math.pow(1 - rate, elapsed / 16.7))
		let busy = false

		for (const sticker of this.stickers) {
			if (sticker.mode === "idle") {
				const difference = sticker.curlTarget - sticker.curl
				if (Math.abs(difference) > 0.2) {
					sticker.curl += difference * ease(0.12)
					busy = true
				} else {
					sticker.curl = sticker.curlTarget
				}
			} else if (sticker.mode === "peel") {
				busy = true
				sticker.fold = add(
					sticker.fold,
					multiply(subtract(sticker.foldTarget, sticker.fold), ease(0.55)),
				)
				const length = Math.hypot(sticker.fold[0], sticker.fold[1])
				if (length > 1) {
					const normal = multiply(sticker.fold, 1 / length)
					const offset = dot(sticker.grabPoint, normal) + length / 2
					const liftedShare =
						Math.abs(polygonArea(cutPolygon(sticker.outline, normal, offset, -1))) / sticker.area
					if (liftedShare > PEEL_OFF_SHARE) this.peelOff(sticker)
				}
			} else if (sticker.mode === "held") {
				busy = true
				// The anchor tracks the pointer almost 1:1; the flap unfolds as the sticker comes up.
				sticker.heldX += (this.pointer[0] - sticker.heldX) * ease(0.6)
				sticker.heldY += (this.pointer[1] - sticker.heldY) * ease(0.6)
				sticker.fold = multiply(sticker.fold, 1 - ease(0.2))
				this.pointerSpeedX *= Math.pow(0.82, elapsed / 16.7)
				const tiltTarget = this.calm ? 0 : clamp(this.pointerSpeedX * 14, -MAX_TILT, MAX_TILT)
				;[sticker.tilt, sticker.tiltVelocity] = springStep(
					sticker.tilt,
					sticker.tiltVelocity,
					tiltTarget,
					TILT_SPRING,
					seconds,
				)
				this.springScale(sticker, HELD_SCALE, LIFT_SPRING, seconds)
			} else if (sticker.mode === "keyboard") {
				if (this.springScale(sticker, KEYBOARD_SCALE, LIFT_SPRING, seconds)) busy = true
			} else if (sticker.mode === "settle") {
				busy = true
				sticker.fold = multiply(sticker.fold, 1 - ease(0.3))
				const scaleMoving = this.springScale(sticker, 1, PRESS_SPRING, seconds)
				if (!scaleMoving && Math.hypot(sticker.fold[0], sticker.fold[1]) < 0.3) {
					sticker.mode = "idle"
					sticker.fold = [0, 0]
					sticker.grabPoint = sticker.restCorner
					sticker.curlTarget = sticker.restLift
				}
			} else if (sticker.mode === "return") {
				busy = true
				sticker.returnElapsed += elapsed
				const progress = clamp((sticker.returnElapsed - sticker.returnDelay) / RETURN_MS, 0, 1)
				const eased = easeInOut(progress)
				const { returnFrom: from, home } = sticker
				sticker.x = from.x + (home.x - from.x) * eased
				sticker.y = from.y + (home.y - from.y) * eased
				sticker.rotation = from.rotation + (home.rotation - from.rotation) * eased
				// Lifted while it travels, so it reads as carried, not slid across the board.
				sticker.scale = 1 + 0.04 * Math.sin(Math.PI * eased)
				if (progress >= 1) {
					sticker.scale = 1
					sticker.scaleVelocity = 0
					sticker.order = sticker.homeOrder
					sticker.mode = "idle"
					sticker.grabPoint = sticker.restCorner
					sticker.curlTarget = sticker.restLift
				}
			}
		}

		this.frameId = busy ? requestAnimationFrame((next) => this.step(next)) : 0
		this.emit()
	}

	/** Moves `scale` toward `target` on a spring. Returns whether it is still moving. */
	private springScale(sticker: Sticker, target: number, spring: Spring, seconds: number) {
		if (this.calm) {
			sticker.scale = target
			sticker.scaleVelocity = 0
			return false
		}
		;[sticker.scale, sticker.scaleVelocity] = springStep(
			sticker.scale,
			sticker.scaleVelocity,
			target,
			spring,
			seconds,
		)
		const moving =
			Math.abs(sticker.scale - target) > 0.0005 || Math.abs(sticker.scaleVelocity) > 0.005
		if (!moving) {
			sticker.scale = target
			sticker.scaleVelocity = 0
		}
		return moving
	}

	/**
	 * The worn corner's curl, shortened until its whole flap lies on paper the main fold has not
	 * lifted. Paper already peeled away cannot also curl on the board, so as the main fold reaches
	 * the worn corner, the corner flattens into it instead of drawing a second flap over the first.
	 */
	private wornCurlBeside(
		sticker: Sticker,
		primary: { normal: Point; offset: number } | undefined,
		curl: number,
	) {
		if (!primary || curl <= 1) return curl
		const inward = this.inward(sticker, sticker.restCorner)
		const fits = (length: number) => {
			const offset = dot(sticker.restCorner, inward) + length / 2
			const lifted = cutPolygon(sticker.outline, inward, offset, -1)
			return lifted.every((point) => dot(point, primary.normal) - primary.offset >= -0.5)
		}
		if (fits(curl)) return curl
		let low = 0
		let high = curl
		for (let step = 0; step < 10; step++) {
			const middle = (low + high) / 2
			if (fits(middle)) low = middle
			else high = middle
		}
		return low
	}

	private draw(sticker: Sticker): StickerFrame {
		const held = sticker.mode === "held"
		const raised = held || sticker.mode === "keyboard" || sticker.mode === "return"
		const resting = sticker.mode === "idle" || sticker.mode === "armed"
		const grabPoint = resting ? sticker.restCorner : sticker.grabPoint
		const fold = resting
			? multiply(this.inward(sticker, sticker.restCorner), sticker.curl)
			: sticker.fold
		const foldLength = Math.hypot(fold[0], fold[1])
		const rotation = sticker.rotation + (held ? sticker.tilt : 0)
		const lifted = clamp((sticker.scale - 1) / 0.05, 0, 1)
		// A drop shadow that always falls down the screen, whatever the rotation.
		const shadow = (offsetY: number, blur: number, alpha: number) => {
			const offset = rotate([0, offsetY], -rotation)
			return `drop-shadow(${offset[0].toFixed(1)}px ${offset[1].toFixed(1)}px ${blur.toFixed(1)}px rgb(0 0 0 / ${alpha.toFixed(2)}))`
		}
		// Held: positioned and rotated around the paper under the pointer.
		const anchor = add(grabPoint, fold)
		const left = held ? sticker.heldX - anchor[0] : sticker.x - sticker.width / 2 + sticker.tug[0]
		const top = held ? sticker.heldY - anchor[1] : sticker.y - sticker.height / 2 + sticker.tug[1]

		const box: StyleMap = {
			left: `${left.toFixed(2)}px`,
			top: `${top.toFixed(2)}px`,
			width: `${sticker.width.toFixed(2)}px`,
			height: `${sticker.height.toFixed(2)}px`,
			zIndex: sticker.order + (raised ? 100 : 0),
			transform: `rotate(${rotation.toFixed(2)}deg) scale(${sticker.scale.toFixed(4)})`,
			transformOrigin: held ? `${anchor[0].toFixed(2)}px ${anchor[1].toFixed(2)}px` : "50% 50%",
			filter: `${shadow(0.6 + lifted * 15, 0.7 + lifted * 14, 0.3 - lifted * 0.08)} ${shadow(1 + lifted * 3, 2 + lifted * 3, 0.13)}`,
		}
		// The back of the paper: white with a soft fold shadow near the crease.
		const paperBack = (normal: Point, offset: number, spread: number) => {
			const centerOffset = dot([sticker.width / 2, sticker.height / 2], normal)
			const span = Math.abs(sticker.width * normal[0]) + Math.abs(sticker.height * normal[1])
			const at = (distance: number) =>
				`${(offset - distance * spread - centerOffset + span / 2).toFixed(1)}px`
			const angle = ((Math.atan2(normal[0], -normal[1]) * 180) / Math.PI).toFixed(1)
			return `linear-gradient(${angle}deg, #ecebe8 ${at(96)}, #f7f6f4 ${at(52)}, #fff ${at(30)}, #e3e2df ${at(14)}, #b9b8b5 ${at(4)}, #8f8e8c ${at(0)})`
		}

		// Each fold line is the perpendicular bisector between its grab point and its fold tip.
		const folds: { normal: Point; offset: number; length: number }[] = []
		const addFold = (point: Point, vector: Point) => {
			const length = Math.hypot(vector[0], vector[1])
			if (length <= 1) return
			const normal = multiply(vector, 1 / length)
			folds.push({ normal, offset: dot(point, normal) + length / 2, length })
		}
		addFold(grabPoint, fold)
		// The worn corner stays curled while another side peels, while held, and while it settles.
		const wornCornerIsPrimary = grabPoint === sticker.restCorner && foldLength > 1
		if (!resting && !wornCornerIsPrimary) {
			const wornCurl = this.wornCurlBeside(sticker, folds[0], sticker.curl)
			addFold(sticker.restCorner, multiply(this.inward(sticker, sticker.restCorner), wornCurl))
		}

		let kept = sticker.outline
		for (const { normal, offset } of folds) kept = cutPolygon(kept, normal, offset, 1)
		const front: StyleMap = { clipPath: clipPolygon(kept) }
		const hiddenFlap = (): { wrap: StyleMap; flap: StyleMap } => ({
			wrap: {},
			flap: { display: "none" },
		})
		const flaps = folds.map(({ normal, offset, length }, index) => {
			// A flap is the part this fold lifts, minus what an earlier fold already lifted.
			let peeled = cutPolygon(sticker.outline, normal, offset, -1)
			for (const earlier of folds.slice(0, index)) {
				peeled = cutPolygon(peeled, earlier.normal, earlier.offset, 1)
			}
			if (peeled.length <= 2) return hiddenFlap()
			const [normalX, normalY] = normal
			const height = clamp(length * 0.06, 1, 9)
			return {
				wrap: {
					filter: `drop-shadow(${(normalX * height * 0.5).toFixed(1)}px ${(normalY * height * 0.5 + height * 0.5).toFixed(1)}px ${(height * 1.1).toFixed(1)}px rgb(0 0 0 / 0.34))`,
				},
				flap: {
					clipPath: clipPolygon(peeled),
					transform: matrix([
						1 - 2 * normalX * normalX,
						-2 * normalX * normalY,
						-2 * normalX * normalY,
						1 - 2 * normalY * normalY,
						2 * offset * normalX,
						2 * offset * normalY,
					]),
					background: paperBack(normal, offset, clamp(length / 70, 0.22, 1)),
				},
			}
		})
		// The main fold's flap is lifted highest, so it paints last, above the worn corner's curl.
		flaps.reverse()
		while (flaps.length < 2) flaps.push(hiddenFlap())

		return {
			id: sticker.id,
			imageSource: sticker.imageSource,
			label: `${sticker.name} sticker. ${sticker.mode === "keyboard" ? "Peeled off" : "Press Enter to peel it off"}`,
			edge: sticker.hot || sticker.mode === "armed" || sticker.mode === "peel",
			raised,
			box,
			front,
			flaps,
			hit: { clipPath: clipPolygon(sticker.outline) },
		}
	}
}

function homeDistance(sticker: Sticker) {
	return Math.hypot(sticker.x - sticker.home.x, sticker.y - sticker.home.y)
}

function buildSticker(placement: StickerPlacement, index: number): Sticker {
	const { shape } = placement
	const width = placement.width
	const height = (width * shape.height) / shape.width
	const outline = shape.outline.map(([x, y]): Point => [(x * width) / 100, (y * height) / 100])
	const center = boundsCenter(outline)
	const cornerRadians = (placement.cornerAngle * Math.PI) / 180
	const cornerDirection: Point = [Math.cos(cornerRadians), Math.sin(cornerRadians)]
	// The outline point furthest in the corner direction is the worn corner.
	const restCorner = outline.reduce((best, point) =>
		dot(subtract(point, center), cornerDirection) > dot(subtract(best, center), cornerDirection)
			? point
			: best,
	)
	const home = { x: placement.x, y: placement.y, rotation: placement.rotation }
	return {
		id: placement.id,
		name: shape.name,
		imageSource: placement.imageSource,
		width,
		height,
		outline,
		center,
		area: Math.abs(polygonArea(outline)),
		home,
		homeOrder: index + 1,
		x: placement.x,
		y: placement.y,
		rotation: placement.rotation,
		order: index + 1,
		mode: "idle",
		restCorner,
		restLift: placement.restLift,
		curl: placement.restLift,
		curlTarget: placement.restLift,
		grabPoint: restCorner,
		fold: [0, 0],
		foldTarget: [0, 0],
		pressStart: [0, 0],
		pressGrab: restCorner,
		pressTouch: false,
		tug: [0, 0],
		heldX: 0,
		heldY: 0,
		tilt: 0,
		tiltVelocity: 0,
		scale: 1,
		scaleVelocity: 0,
		returnFrom: home,
		returnElapsed: 0,
		returnDelay: 0,
		keyboardHome: [placement.x, placement.y],
		hot: false,
		pressed: false,
		moved: false,
	}
}

// ---------- motion ----------

type Spring = { stiffness: number; damping: number }

/** One semi-implicit Euler step of a unit-mass spring, split into small sub-steps for stability. */
function springStep(
	value: number,
	velocity: number,
	target: number,
	spring: Spring,
	seconds: number,
): [number, number] {
	const subSteps = Math.max(1, Math.ceil(seconds / 0.004))
	const delta = seconds / subSteps
	let position = value
	let speed = velocity
	for (let index = 0; index < subSteps; index++) {
		speed += (-spring.stiffness * (position - target) - spring.damping * speed) * delta
		position += speed * delta
	}
	return [position, speed]
}

/** cubic-bezier(0.77, 0, 0.175, 1), the strong ease-in-out for on-screen movement. */
function easeInOut(progress: number) {
	return cubicBezier(0.77, 0, 0.175, 1, progress)
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number, progress: number) {
	if (progress <= 0) return 0
	if (progress >= 1) return 1
	const curve = (a: number, b: number, t: number) =>
		3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3
	const slope = (a: number, b: number, t: number) =>
		3 * a * (1 - t) ** 2 + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t ** 2
	// Solve x(t) = progress with Newton steps, falling back to bisection.
	let t = progress
	for (let index = 0; index < 8; index++) {
		const error = curve(x1, x2, t) - progress
		const derivative = slope(x1, x2, t)
		if (Math.abs(error) < 1e-5) break
		if (Math.abs(derivative) < 1e-6) break
		t = clamp(t - error / derivative, 0, 1)
	}
	let low = 0
	let high = 1
	for (let index = 0; index < 20 && Math.abs(curve(x1, x2, t) - progress) > 1e-5; index++) {
		if (curve(x1, x2, t) < progress) low = t
		else high = t
		t = (low + high) / 2
	}
	return curve(y1, y2, t)
}

// ---------- geometry ----------

const subtract = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]]
const multiply = (a: Point, factor: number): Point => [a[0] * factor, a[1] * factor]
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]
const normalize = (a: Point) => multiply(a, 1 / (Math.hypot(a[0], a[1]) || 1))
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function rotate(point: Point, degrees: number): Point {
	const radians = (degrees * Math.PI) / 180
	const cos = Math.cos(radians)
	const sin = Math.sin(radians)
	return [point[0] * cos - point[1] * sin, point[0] * sin + point[1] * cos]
}

function polygonArea(polygon: Point[]) {
	return (
		polygon.reduce((total, point, index) => {
			const next = polygon[(index + 1) % polygon.length]
			return total + point[0] * next[1] - next[0] * point[1]
		}, 0) / 2
	)
}

function boundsCenter(polygon: Point[]): Point {
	const xs = polygon.map((point) => point[0])
	const ys = polygon.map((point) => point[1])
	return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
}

/** The part of a polygon on one side of the line `normal · point = offset`. */
function cutPolygon(polygon: Point[], normal: Point, offset: number, side: 1 | -1) {
	const kept: Point[] = []
	polygon.forEach((point, index) => {
		const next = polygon[(index + 1) % polygon.length]
		const here = (dot(point, normal) - offset) * side
		const there = (dot(next, normal) - offset) * side
		if (here >= 0) kept.push(point)
		if (here * there < 0)
			kept.push(add(point, multiply(subtract(next, point), here / (here - there))))
	})
	return kept
}

function clipPolygon(polygon: Point[]) {
	if (polygon.length < 3) return "polygon(0 0, 0 0, 0 0)"
	return `polygon(${polygon.map((point) => `${point[0].toFixed(1)}px ${point[1].toFixed(1)}px`).join(", ")})`
}

function matrix(values: number[]) {
	return `matrix(${values.map((value) => value.toFixed(4)).join(", ")})`
}

/** Closest point on the polygon's edges to `point`, and its distance. */
function nearestOnOutline(polygon: Point[], point: Point): [Point, number] {
	let closest: Point = polygon[0] ?? [0, 0]
	let shortest = Infinity
	polygon.forEach((start, index) => {
		const edge = subtract(polygon[(index + 1) % polygon.length], start)
		const along = clamp(dot(subtract(point, start), edge) / (dot(edge, edge) || 1), 0, 1)
		const candidate = add(start, multiply(edge, along))
		const distance = Math.hypot(point[0] - candidate[0], point[1] - candidate[1])
		if (distance < shortest) {
			shortest = distance
			closest = candidate
		}
	})
	return [closest, shortest]
}
