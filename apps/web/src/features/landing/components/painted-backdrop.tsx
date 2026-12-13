import { HERO_PAINTINGS } from '../landing.constants'

const [first, second] = HERO_PAINTINGS

// Two paintings behind the hero, cross-fading on a 16-second loop, under a scrim that keeps the text readable.
// With reduced motion, only the first painting shows.
export function PaintedBackdrop() {
  return (
    <>
      <img
        src={first.src}
        srcSet={first.srcSet}
        sizes="100vw"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 size-full object-cover object-[58%_20%] md:object-[50%_20%]"
      />
      <img
        src={second.src}
        srcSet={second.srcSet}
        sizes="100vw"
        alt=""
        className="absolute inset-0 size-full animate-painting-in object-cover object-[50%_30%] opacity-0 motion-reduce:animate-none"
      />
      <div className="absolute inset-0 bg-linear-to-b from-background/90 via-background/80 via-40% to-background/0 to-60% md:via-background/78 md:via-36% md:to-56%" />
    </>
  )
}

// Names the painting on screen, changing with it.
export function PaintingCredit() {
  return (
    <p className="grid justify-items-center px-6 pt-3 text-center text-small text-muted-foreground md:pt-4">
      <span className="col-start-1 row-start-1 animate-painting-out motion-reduce:animate-none">{first.credit}</span>
      <span className="col-start-1 row-start-1 animate-painting-in opacity-0 motion-reduce:animate-none">{second.credit}</span>
    </p>
  )
}
