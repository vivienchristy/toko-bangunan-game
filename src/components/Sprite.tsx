import type { Sprite as SpriteData } from "../art/pixel";

type Props = {
  sprite: SpriteData;
  /** Whole-number scale keeps every pixel the same size. */
  scale?: number;
  className?: string;
  alt?: string;
};

export function Sprite({ sprite, scale = 3, className, alt = "" }: Props) {
  return (
    <img
      className={`sprite ${className ?? ""}`}
      src={sprite.src}
      width={sprite.w * scale}
      height={sprite.h * scale}
      alt={alt}
      draggable={false}
    />
  );
}
