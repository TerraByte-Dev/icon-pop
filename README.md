<p align="center">
  <img src="web/gifs/globe-terra.gif" width="150" alt="TerraByte logo locked in a turning glass globe">
  <img src="web/gifs/depth-terra.gif" width="150" alt="TerraByte logo at the bottom of green cut paper layers">
  <img src="web/gifs/neon-terra.gif" width="150" alt="TerraByte logo as a neon sign">
  <img src="web/gifs/chrome-terra.gif" width="150" alt="TerraByte logo in spinning chrome">
  <img src="web/gifs/foil-terra.gif" width="150" alt="TerraByte logo sticker on rainbow foil">
</p>

# icon-pop

Give it a flat logo. It gives you back an animated 3D icon for your Discord server.

Everyone else's icon sits there. Yours moves when somebody hovers it. If you use this, a star helps other server
owners find it.

## Copy this prompt

Paste it into Claude Code, Codex or any AI that can run code, with your logo attached.

```text
Turn my logo into an animated Discord server icon with https://github.com/TerraByte-Dev/icon-pop
Read AGENT.md in that repo and follow it.
Look: globe
Colors: from my logo
Use the logo I attached. If there isn't one, ask me for it.
```

Swap the last word of the **Look** line for any of these:

| | Look | What it does |
|---|---|---|
| <img src="web/gifs/globe-skull.gif" width="80" alt=""> | `globe` | your logo, locked inside a turning glass globe |
| <img src="web/gifs/chrome-crown.gif" width="80" alt=""> | `chrome` | polished metal, one heavy spin |
| <img src="web/gifs/puff-mushroom.gif" width="80" alt=""> | `puff` | an inflated toy that breathes in and pops |
| <img src="web/gifs/neon-ghost.gif" width="80" alt=""> | `neon` | a neon sign that cuts out and slams back on |
| <img src="web/gifs/depth-bolt.gif" width="80" alt=""> | `depth` | cut paper layers that ripple outwards |
| <img src="web/gifs/foil-skull.gif" width="80" alt=""> | `foil` | a sticker on rainbow foil |

And **Colors** for `terrabyte`, `sunset`, `ocean`, `candy`, `toxic`, `ember`, `royal`, `gold`, `mono`, or any hex colour.

## Or make it in your browser

**[Open the maker](https://terrabyte-dev.github.io/icon-pop/web/)**, drop your logo in, pick a preset, press Make the GIF.
Nothing is uploaded. Your own graphics card draws it.

## Or run it yourself

You need Node 18 or newer and Chrome, Edge or Chromium. There is nothing to install.

```bash
git clone --depth 1 https://github.com/TerraByte-Dev/icon-pop
cd icon-pop
node pop.mjs logo.png --try                                # one picture of every look
node pop.mjs logo.png --look depth --palette sunset -o icon.gif
```

## Put it on your server

1. Animated server icons need **Boost Level 1**, which is 2 boosts. Below that the icon stays still.
2. Open Server Settings and upload the GIF as the server icon. Leave it square; Discord rounds the corners.
3. Hover it. The rest of the time it rests on frame one, which is always the finished picture.

The globe at the top of this page is the icon of [my Discord](https://discord.gg/MXBYHMpWk8). Come show me yours.

## How it works

The logo becomes a distance field, the distance field becomes a solid object, and one shader per look lights it and
films it with real motion blur. The GIF is packed to stay under 8 MB. The engine is in
[`web/engine.js`](web/engine.js) and the looks are in [`web/looks.js`](web/looks.js).

MIT licensed. The TerraByte logo belongs to TerraByte Solutions LLC. Uses
[gifenc](https://github.com/mattdesl/gifenc) (MIT) and [Rubik](https://github.com/googlefonts/rubik) (OFL).
