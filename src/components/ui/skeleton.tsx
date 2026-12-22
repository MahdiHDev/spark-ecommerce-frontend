import { cn } from "cn"

type SkeletonProps = React.ComponentProps<"div"> & {
  animation?: "pulse" | "wave"
}

function Skeleton({ animation = "pulse", className, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "rounded-md",
        animation === "wave"
          ? "animate-wave motion-reduce:animate-none bg-[linear-gradient(90deg,#d4d4d8_0%,#d4d4d8_35%,#fafafa_50%,#d4d4d8_65%,#d4d4d8_100%)] bg-[length:200%_100%]"
          : "animate-pulse bg-muted",
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton }
