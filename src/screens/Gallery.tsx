import { AVATAR_IDS, avatarSprite } from "../art/customers";
import { itemSprite } from "../art/items";
import { icon, tile, type IconId, type TileId } from "../art/tiles";
import { Sprite } from "../components/Sprite";
import { ITEMS } from "../game/state";
import type { Reaction } from "../game/types";

const REACTIONS: Reaction[] = ["happy", "okay", "annoyed"];
const TILES: TileId[] = ["wall", "plank", "shelfBack", "counter", "awning", "shutter"];
const ICONS: IconId[] = ["coin", "basket", "soundOn", "soundOff", "pause", "clock", "check", "cross", "bang", "star", "question"];

/** Every asset side by side, to catch style drift. Open with #gallery. */
export function Gallery() {
  return (
    <section className="gallery">
      <h1 className="hud-font">Galeri aset</h1>

      <h2 className="hud-font">Barang (16×16, ×4)</h2>
      <div className="gallery-grid">
        {ITEMS.map((item) => (
          <figure key={item.id}>
            <Sprite sprite={itemSprite(item.id)} scale={4} />
            <figcaption>{item.name}</figcaption>
          </figure>
        ))}
      </div>

      <h2 className="hud-font">Pelanggan (32×32, ×3)</h2>
      <div className="gallery-grid wide">
        {AVATAR_IDS.map((id) => (
          <figure key={id}>
            <div className="row">
              {REACTIONS.map((r) => (
                <Sprite key={r} sprite={avatarSprite(id, r)} scale={3} />
              ))}
            </div>
            <figcaption>{id}</figcaption>
          </figure>
        ))}
      </div>

      <h2 className="hud-font">Tile &amp; ikon</h2>
      <div className="gallery-grid">
        {TILES.map((t) => (
          <figure key={t}>
            <Sprite sprite={tile(t)} scale={4} />
            <figcaption>{t}</figcaption>
          </figure>
        ))}
        {ICONS.map((i) => (
          <figure key={i} className={i.startsWith("sound") || i === "pause" ? "dark" : ""}>
            <Sprite sprite={icon(i)} scale={4} />
            <figcaption>{i}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
